import { NextRequest, NextResponse } from "next/server";
import { connection } from "next/server";
import Razorpay from "razorpay";
import mongoose from "mongoose";
import { auth } from "@/auth";
import { dbConnect } from "@/lib/db";

function calculateRetentionFee(cancelledAt?: Date | string | null) {
  if (!cancelledAt) return { daysSinceCancel: 0, feeInRupees: 0, tierLabel: "Free Grace Window (0–15 Days)" };

  const diffMs = Math.max(0, Date.now() - new Date(cancelledAt).getTime());
  const daysSinceCancel = Math.floor(diffMs / (1000 * 60 * 60 * 24));

  if (daysSinceCancel <= 15) {
    return {
      daysSinceCancel,
      feeInRupees: 1,
      tierLabel: "Free Retention Window (Days 0–15)",
    };
  }
  if (daysSinceCancel <= 22) {
    return {
      daysSinceCancel,
      feeInRupees: 50,
      tierLabel: "Standard Reactivation Fee (Days 16–22)",
    };
  }
  return {
    daysSinceCancel,
    feeInRupees: 100,
    tierLabel: "Late Reactivation Fee (Day 23 – End of Cycle)",
  };
}

export async function POST(req: NextRequest) {
  try {
    await connection();
    const session = await auth();

    if (!session?.user?.email) {
      return NextResponse.json({ success: false, error: "Please sign in first." }, { status: 401 });
    }

    await dbConnect();
    const db = mongoose.connection.db;
    const email = session.user.email.toLowerCase().trim();
    const user = await db?.collection("users").findOne({ email });

    if (!user) {
      return NextResponse.json({ success: false, error: "User record not found." }, { status: 404 });
    }

    const { daysSinceCancel, feeInRupees, tierLabel } = calculateRetentionFee(user.cancelledAt);

    const keyId = process.env.RAZORPAY_KEY_ID?.trim();
    const keySecret = process.env.RAZORPAY_KEY_SECRET?.trim();
    const planId = process.env.RAZORPAY_PLAN_ID?.trim() || "plan_test_ProMonthly";

    if (!keyId || !keySecret) {
      return NextResponse.json({ success: false, error: "Missing Razorpay keys." }, { status: 500 });
    }

    const razorpay = new Razorpay({ key_id: keyId, key_secret: keySecret });

    // Schedule next recurring ₹499 charge only AFTER their already-paid cycle ends
    const existingEndUnix = user.currentPeriodEnd
      ? Math.floor(new Date(user.currentPeriodEnd).getTime() / 1000)
      : 0;
    const minFutureUnix = Math.floor(Date.now() / 1000) + 300; // At least 5 mins in future
    const startAtUnix = existingEndUnix > minFutureUnix ? existingEndUnix : undefined;

    // 1. FREE RETENTION (0 to 15 Days): Zero upfront charge; schedule new subscription at cycle end
    if (feeInRupees === 0) {
      const subPayload: any = {
        plan_id: planId,
        customer_notify: 1,
        total_count: 12,
        quantity: 1,
        notes: {
          user_email: email,
          retention_type: "free_within_15_days",
        },
      };
      if (startAtUnix) subPayload.start_at = startAtUnix;

      const newSub = await razorpay.subscriptions.create(subPayload);

      await db?.collection("users").updateOne(
        { _id: user._id },
        {
          $set: {
            plan: "PRO",
            subscriptionStatus: "active",
            razorpaySubscriptionId: newSub.id,
            cancelledAt: null,
            updatedAt: new Date(),
          },
        }
      );

      return NextResponse.json({
        success: true,
        freeRetained: true,
        subscriptionId: newSub.id,
        razorpayKeyId: keyId,
        userEmail: email,
        feeInRupees: 0,
        tierLabel,
      });
    }

    // 2. PAID RETENTION (Days 16–22 = ₹50 | Day 23+ = ₹100):
    // Charge the activation fee upfront via addon while deferring ₹499 renewal to cycle end
    const paidSubPayload: any = {
      plan_id: planId,
      customer_notify: 1,
      total_count: 12,
      quantity: 1,
      addons: [
        {
          item: {
            name: `PRO Subscription Reactivation Fee (${daysSinceCancel} days post-cancellation)`,
            amount: feeInRupees * 100, // Convert Rupees to Paise (5000 or 10000)
            currency: "INR",
          },
        },
      ],
      notes: {
        user_email: email,
        retention_type: `paid_fee_${feeInRupees}`,
      },
    };
    if (startAtUnix) paidSubPayload.start_at = startAtUnix;

    const subscription = await razorpay.subscriptions.create(paidSubPayload);

    return NextResponse.json({
      success: true,
      freeRetained: false,
      subscriptionId: subscription.id,
      razorpayKeyId: keyId,
      userEmail: email,
      feeInRupees,
      tierLabel,
    });
  } catch (error: any) {
    const description =
      error?.error?.description || error?.message || "Failed to retain subscription.";
    return NextResponse.json({ success: false, error: description }, { status: 500 });
  }
}

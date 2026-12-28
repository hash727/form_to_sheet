import { NextRequest, NextResponse } from "next/server";
import { connection } from "next/server";
import crypto from "node:crypto";
import mongoose from "mongoose";
import { auth } from "@/auth";
import { dbConnect } from "@/lib/db";

export async function POST(req: NextRequest) {
  try {
    await connection();
    const session = await auth();

    if (!session?.user?.email) {
      return NextResponse.json(
        { success: false, error: "Unauthenticated request." },
        { status: 401 }
      );
    }

    const {
      razorpay_payment_id,
      razorpay_subscription_id,
      razorpay_signature,
      isRetention,
    } = await req.json();

    if (!razorpay_payment_id || !razorpay_subscription_id || !razorpay_signature) {
      return NextResponse.json(
        { success: false, error: "Missing Razorpay verification fields." },
        { status: 400 }
      );
    }

    const keySecret = process.env.RAZORPAY_KEY_SECRET?.trim();
    if (!keySecret) {
      return NextResponse.json(
        { success: false, error: "Missing server secret key." },
        { status: 500 }
      );
    }

    // Razorpay Subscription signature formula: hmac_sha256(payment_id + "|" + subscription_id, key_secret)
    const generatedSignature = crypto
      .createHmac("sha256", keySecret)
      .update(`${razorpay_payment_id}|${razorpay_subscription_id}`)
      .digest("hex");

    if (generatedSignature !== razorpay_signature) {
      return NextResponse.json(
        { success: false, error: "Invalid payment signature." },
        { status: 400 }
      );
    }

    await dbConnect();
    const db = mongoose.connection.db;
    const email = session.user.email.toLowerCase().trim();
    const existingUser = await db?.collection("users").findOne({ email });

    // For retention, preserve their existing cycle end date if still in the future;
    // for a brand-new PRO upgrade, set cycle end to 30 days from today.
    const existingEnd = existingUser?.currentPeriodEnd
      ? new Date(existingUser.currentPeriodEnd)
      : null;
    const nextPeriodEnd =
      isRetention && existingEnd && existingEnd.getTime() > Date.now()
        ? existingEnd
        : new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);

    await db?.collection("users").updateOne(
      { email },
      {
        $set: {
          plan: "PRO",
          subscriptionStatus: "active",
          mandateFailed: false,
          mandateFailureReason: null,
          cancelledAt: null,
          razorpaySubscriptionId: razorpay_subscription_id,
          lastPaymentId: razorpay_payment_id,
          currentPeriodEnd: nextPeriodEnd,
          updatedAt: new Date(),
        },
      }
    );

    return NextResponse.json({ success: true }, { status: 200 });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || "Payment verification failed." },
      { status: 500 }
    );
  }
}

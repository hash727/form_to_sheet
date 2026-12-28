import { NextRequest, NextResponse } from "next/server";
import { connection } from "next/server";
import Razorpay from "razorpay";
import { auth } from "@/auth";

export async function POST(req: NextRequest) {
  try {
    await connection();
    const session = await auth();

    if (!session?.user?.email) {
      return NextResponse.json(
        { success: false, error: "Please sign in before upgrading." },
        { status: 401 }
      );
    }

    const keyId = process.env.RAZORPAY_KEY_ID?.trim() || "";
    const keySecret = process.env.RAZORPAY_KEY_SECRET?.trim() || "";

    console.log("🔍 Loaded Razorpay Key ID:", keyId.slice(0, 12) + "..." + keyId.slice(-4), "Length:", keyId.length);
    console.log("🔍 Loaded Razorpay Secret:", keySecret.slice(0, 4) + "..." + keySecret.slice(-4), "Length:", keySecret.length);


    if (!keyId || !keySecret) {
      return NextResponse.json(
        { success: false, error: "Missing backend Razorpay keys." },
        { status: 500 }
      );
    }

    const razorpayInstance = new Razorpay({
      key_id: keyId,
      key_secret: keySecret,
    });

    const subscription = await razorpayInstance.subscriptions.create({
      plan_id: process.env.RAZORPAY_PLAN_ID || "plan_test_ProMonthly",
      customer_notify: 1,
      total_count: 12,
      quantity: 1,
      notes: {
        user_email: session.user.email.toLowerCase().trim(),
      },
    });

    return NextResponse.json(
      {
        success: true,
        subscriptionId: subscription.id,
        razorpayKeyId: keyId,
        userEmail: session.user.email,
      },
      { status: 200 }
    );
  } catch (error: any) {
    console.error("Razorpay Subscription Error:", JSON.stringify(error, null, 2))
    const description =
    error?.error?.description ||
    error?.message ||
    "Failed to initialize subscription.";
    return NextResponse.json(
      { success: false, error: description || "Failed to initialize subscription." },
      { status: 500 }
    );
  }
}

// export const runtime = "nodejs";

import { NextRequest, NextResponse } from "next/server";
import { connection } from "next/server";
import crypto from "node:crypto";
import mongoose from "mongoose";
import { dbConnect } from "@/lib/db";

export async function POST(req: NextRequest) {
  try {
    await connection();

    const rawBody = await req.text();
    const razorpaySignature = req.headers.get("x-razorpay-signature");

    if (!razorpaySignature) {
      console.error("❌ Webhook 400: Missing x-razorpay-signature header");
      return NextResponse.json({ error: "Missing signature header." }, { status: 400 });
    }

    const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET?.trim();
    if (!webhookSecret) {
      console.error("❌ Webhook 500: RAZORPAY_WEBHOOK_SECRET is missing in .env.local");
      return NextResponse.json({ error: "Missing webhook secret." }, { status: 500 });
    }

    const expectedSignature = crypto
      .createHmac("sha256", webhookSecret)
      .update(rawBody)
      .digest("hex");

    if (expectedSignature !== razorpaySignature) {
      console.error("❌ Webhook 400: Signature mismatch!", {
        secretPrefix: webhookSecret.slice(0, 4) + "...",
        secretLength: webhookSecret.length,
        receivedSigPrefix: razorpaySignature.slice(0, 10),
        expectedSigPrefix: expectedSignature.slice(0, 10),
      });
      return NextResponse.json({ error: "Invalid signature mismatch." }, { status: 400 });
    }

    const eventData = JSON.parse(rawBody);
    const eventName: string = eventData.event;
    console.log("✅ Verified Webhook Event:", eventName);

    const subEntity = eventData.payload?.subscription?.entity;
    const tokenEntity = eventData.payload?.token?.entity;
    const paymentEntity = eventData.payload?.payment?.entity;

    const customerEmail = (
      subEntity?.notes?.user_email ||
      tokenEntity?.notes?.user_email ||
      paymentEntity?.email ||
      ""
    )
      .toLowerCase()
      .trim();

    if (!customerEmail || !subEntity) {
      return NextResponse.json({ received: true }, { status: 200 });
    }

    await dbConnect();
    const db = mongoose.connection.db;

    // Razorpay sends Unix timestamps in seconds -> convert to JS Date (ms)
    const periodEnd = subEntity.current_end
      ? new Date(subEntity.current_end * 1000)
      : new Date(Date.now() + 32 * 24 * 60 * 60 * 1000);

    // // 1. MONTHLY RENEWAL OR INITIAL ACTIVATION SUCCEEDED
    // if (eventName === "subscription.activated" || eventName === "subscription.charged") {
    //   await db?.collection("users").updateOne(
    //     { email: customerEmail },
    //     {
    //       $set: {
    //         plan: "PRO",
    //         subscriptionStatus: "active",
    //         razorpaySubscriptionId: subEntity.id,
    //         currentPeriodEnd: periodEnd,
    //         updatedAt: new Date(),
    //       },
    //     }
    //   );
    // }

    // // 2. MONTHLY RENEWAL FAILED (GRACE / RETRY PERIOD)
    // if (eventName === "subscription.pending") {
    //   await db?.collection("users").updateOne(
    //     { email: customerEmail },
    //     {
    //       $set: {
    //         subscriptionStatus: "pending",
    //         updatedAt: new Date(),
    //       },
    //     }
    //   );
    // }

    // // 3. UNPAID AFTER RETRIES OR CANCELLED -> DOWNGRADE TO FREE
    // if (
    //   eventName === "subscription.halted" ||
    //   eventName === "subscription.cancelled" ||
    //   eventName === "subscription.completed"
    // ) {
    //   await db?.collection("users").updateOne(
    //     { email: customerEmail },
    //     {
    //       $set: {
    //         plan: "FREE",
    //         subscriptionStatus: subEntity.status || "halted",
    //         updatedAt: new Date(),
    //       },
    //     }
    //   );
    // }

     // 1. INITIAL OR RENEWAL CHARGE SUCCEEDED
     if (eventName === "subscription.activated" || eventName === "subscription.charged") {
      const periodEnd = subEntity?.current_end
        ? new Date(subEntity.current_end * 1000)
        : new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);

      await db?.collection("users").updateOne(
        { email: customerEmail },
        {
          $set: {
            plan: "PRO",
            subscriptionStatus: "active",
            mandateFailed: false,
            cancelledAt: null,
            mandateFailureReason: null,
            razorpaySubscriptionId: subEntity?.id,
            razorpayCustomerId: subEntity?.customer_id || paymentEntity?.customer_id || null,
            razorpayTokenId: paymentEntity?.token_id || tokenEntity?.id || null,
            currentPeriodEnd: periodEnd,
            updatedAt: new Date(),
          },
        }
      );
    }

    // 2. TOKEN / MANDATE REJECTED BY BANK OR MANDATE HUB (e.g., card_mandate_bin_not_supported)
    if (eventName === "token.rejected" || eventName === "token.paused" || eventName === "token.cancelled") {
      const failureReason =
        tokenEntity?.error_description ||
        tokenEntity?.error_code ||
        "card_mandate_bin_not_supported";

      await db?.collection("users").updateOne(
        { email: customerEmail },
        {
          $set: {
            mandateFailed: true,
            mandateFailureReason: failureReason,
            razorpayTokenId: tokenEntity?.id || null,
            subscriptionStatus: "mandate_rejected",
            updatedAt: new Date(),
          },
        }
      );
    }

    // 3. SUBSCRIPTION HALTED AFTER ALL RETRIES FAILED
    if (eventName === "subscription.halted" || eventName === "subscription.cancelled") {
      const existingUser = await db?.collection("users").findOne({ email: customerEmail });
      const stillInPaidCycle =
        existingUser?.currentPeriodEnd &&
        new Date(existingUser.currentPeriodEnd).getTime() > Date.now();

      await db?.collection("users").updateOne(
        { email: customerEmail },
        {
          $set: {
            plan: stillInPaidCycle ? "PRO" : "FREE",
            mandateFailed: eventName === "subscription.halted",
            subscriptionStatus: subEntity?.status || "halted",
            cancelledAt: existingUser?.cancelledAt || new Date(),
            updatedAt: new Date(),
          },
        }
      );
    }

    return NextResponse.json({ received: true }, { status: 200 });
  } catch (error: any) {
    console.error("💥 Webhook Crash:", error.message);
    return NextResponse.json(
      { error: error.message || "Internal Server Error" },
      { status: 500 }
    );
  }
}

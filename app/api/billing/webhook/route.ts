// export const dynamic = "force-dynamic";
// export const runtime = "nodejs";

import { NextRequest, NextResponse } from "next/server";
import crypto from "node:crypto"; // 👈 Native Node crypto validation engine [0.1.1]
import { dbConnect } from "@/lib/db";
import mongoose from "mongoose";
import { connection } from "next/server";

export async function POST(req: NextRequest) {
  try {
    await connection();
    // 1. Read the raw text body payload exactly as transmitted [1.2.1, 1.2.3]
    const rawBody = await req.text();
    
    // 2. Extract Razorpay's cryptographic verification signature header
    const razorpaySignature = req.headers.get("x-razorpay-signature");

    if (!razorpaySignature) {
      return NextResponse.json({ error: "Missing signature header confirmation." }, { status: 400 });
    }

    // 3. Cryptographically compute the signature hash locally to verify authenticity
    const expectedSignature = crypto
      .createHmac("sha256", process.env.RAZORPAY_WEBHOOK_SECRET!)
      .update(rawBody)
      .digest("hex");

    // Security Gatecheck: Block the request if signatures do not match
    if (expectedSignature !== razorpaySignature) {
      console.warn("⚠️ Unauthorized forged webhook packet dropped.");
      return NextResponse.json({ error: "Invalid signature validation mismatch." }, { status: 400 });
    }

    // 4. Decode verified data payload
    const eventData = JSON.parse(rawBody);
    console.log(`🚀 Verified Razorpay Webhook Received Event: ${eventData.event}`);

    await dbConnect();
    const db = mongoose.connection.db;
    if (!db) throw new Error("Database network instance offline.");

    // 5. Handle active processing events
    if (eventData.event === "subscription.activated" || eventData.event === "subscription.charged") {
      const subscriptionEntity = eventData.payload.subscription.entity;
      
      // Extract the tracking customer email tag we embedded during checkout setup
      const customerEmail = subscriptionEntity.notes?.user_email;
      const razorpaySubId = subscriptionEntity.id;

      if (customerEmail) {
        // Upgrade user status cleanly inside your MongoDB Atlas collection cluster
        await db.collection("users").updateOne(
          { email: customerEmail },
          { 
            $set: { 
              plan: "PRO",
              subscriptionId: razorpaySubId
            } 
          }
        );
        console.log(`✨ Successfully upgraded User: ${customerEmail} to PRO tier via Webhook sync!`);
      }
    }

    // Return clean 200 OK statement to let Razorpay know the data was processed safely
    return NextResponse.json({ received: true }, { status: 200 });

  } catch (error: any) {
    console.error("💥 Webhook Handler Crash:", error.message);
    return NextResponse.json({ error: error.message || "Internal Server Error" }, { status: 500 });
  }
}

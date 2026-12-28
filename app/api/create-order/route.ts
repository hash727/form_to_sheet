// export const dynamic = "force-dynamic";
// export const runtime = "nodejs"; // 👈 Guarantees outbound TCP/HTTP socket access

import { connection } from "next/server";

import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {
  try {

    await connection();

    const { amount } = await req.json();

    // Edge-case parameter checking: Validate minimum threshold (100 Paise = ₹1) [0.1.10]
    if (!amount || amount < 100) {
      return NextResponse.json({ error: "Order amount less than minimum allowed (100 paise)." }, { status: 400 });
    }

    const keyId = process.env.RAZORPAY_KEY_ID;
    const keySecret = process.env.RAZORPAY_KEY_SECRET;

    if (!keyId || !keySecret) {
      return NextResponse.json({ error: "Missing backend Razorpay secret keys configuration inside env file." }, { status: 500 });
    }

    const authPair = Buffer.from(`${keyId}:${keySecret}`).toString("base64");

    const razorpayResponse = await fetch("https://razorpay.com", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Basic ${authPair}`, // 👈 Passes the clean verified basic auth pair [1.12.1]
      },
      body: JSON.stringify({
        amount: Math.round(amount),
        currency: "INR",
        receipt: `rcpt_${Date.now().toString().slice(-6)}`,
      }),
    });

    const orderData = await razorpayResponse.json();

    if (!razorpayResponse.ok) {
      return NextResponse.json({ error: orderData.error?.description || "Gateway order initialization failed." }, { status: 500 });
    }

    // Return fields back to client context safely [0.1.10]
    return NextResponse.json({
      success: true,
      order_id: orderData.id,
      amount: orderData.amount,
      currency: orderData.currency,
    }, { status: 200 });

  } catch (error: any) {
    return NextResponse.json({ error: error.message || "Internal Server Error" }, { status: 500 });
  }
}

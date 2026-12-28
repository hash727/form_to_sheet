import { NextRequest, NextResponse } from "next/server";
import { connection } from "next/server"; 

export async function POST(req: NextRequest) {
  try {
    await connection(); 

    const keyId = process.env.RAZORPAY_KEY_ID;
    if (!keyId) {
      return NextResponse.json({ error: "Missing backend Razorpay key configuration inside env file." }, { status: 500 });
    }

    // 💡 THE SOLUTON: Instantly return your configuration variables to bypass server network hangs [1]
    return NextResponse.json({
      success: true,
      razorpayKeyId: keyId,
      planId: process.env.PLAN_ID, // 👈 Ensure this matches your real Plan ID from Razorpay dashboard setup
    }, { status: 200 });

  } catch (error: any) {
    return NextResponse.json({ error: error.message || "Internal Server Error" }, { status: 500 });
  }
}

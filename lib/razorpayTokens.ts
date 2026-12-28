import Razorpay from "razorpay";

export async function verifyTokenReadyForDebit(customerId: string, tokenId: string) {
  const keyId = process.env.RAZORPAY_KEY_ID?.trim();
  const keySecret = process.env.RAZORPAY_KEY_SECRET?.trim();

  if (!keyId || !keySecret || !customerId || !tokenId) {
    return { ready: false, status: "missing_credentials_or_ids" };
  }

  const razorpay = new Razorpay({ key_id: keyId, key_secret: keySecret });

  // Calls GET /v1/customers/:customer_id/tokens/:token_id
  const token: any = await razorpay.customers.fetchToken(customerId, tokenId);
  const status = token?.recurring_details?.status || token?.status || "unknown";

  return {
    ready: status === "confirmed",
    status,
    failureReason: token?.recurring_details?.failure_reason || null,
  };
}

import mongoose, { Schema, model, models } from "mongoose";

const UserSchema = new Schema({
  email: { type: String, required: true, unique: true },
  emailVerified: { type: Date, default: null },
  // 💡 Add billing tier configuration tracking fields
  plan: { type: String, enum: ["FREE", "PRO"], default: "FREE" },
  subscriptionId: { type: String, default: null }, // Stores Razorpay/Stripe subscription reference id
});

export const User = models.User || model("User", UserSchema, "users");

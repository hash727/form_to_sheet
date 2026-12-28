"use server";

import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import { dbConnect } from "@/lib/db";
import nodemailer from "nodemailer";

export async function registerUser(data: { name: string; email: string; password: string }) {
  try {
    const email = data.email.toLowerCase().trim();
    if (!email || data.password.length < 6) {
      return { success: false, error: "Valid email and password (min 6 characters) required." };
    }

    await dbConnect();
    const db = mongoose.connection.db;
    if (!db) throw new Error("Database connection unavailable.");

    const existing = await db.collection("users").findOne({ email });
    if (existing) {
      return { success: false, error: "An account with this email already exists." };
    }

    const hashedPassword = await bcrypt.hash(data.password, 10);

    await db.collection("users").insertOne({
      name: data.name.trim(),
      email,
      password: hashedPassword,
      plan: "FREE",
      createdAt: new Date(),
    });

    return { success: true };
  } catch (err: any) {
    return { success: false, error: err.message || "Registration failed." };
  }
}

export async function requestPasswordReset(emailInput: string) {
  try {
    const email = emailInput.toLowerCase().trim();
    await dbConnect();
    const db = mongoose.connection.db;
    if (!db) throw new Error("Database connection unavailable.");

    const user = await db.collection("users").findOne({ email });
    if (!user) {
      return {
        success: true,
        message: "If an account exists for that email, a reset link has been generated.",
      };
    }

    const resetToken = crypto.randomBytes(32).toString("hex");
    const resetTokenExpiry = new Date(Date.now() + 30 * 60 * 1000); // 30 minutes

    await db.collection("users").updateOne(
      { _id: user._id },
      { $set: { resetToken, resetTokenExpiry } }
    );

    const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
    const resetLink = `${appUrl}/reset-password?token=${resetToken}`;
    console.log(`🔑 Password Reset Link for ${email}: ${resetLink}`);

    const transporter = nodemailer.createTransport({
      service: "gmail",
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });
    
    await transporter.sendMail({
      from: `"FormToSheet" <${process.env.SMTP_USER}>`,
      to: email,
      subject: "Reset your FormToSheet password",
      html: `<p>Reset your password (valid 30 mins): <a href="${resetLink}">${resetLink}</a></p>`,
    });
    
    return {
      success: true,
      message: "Password reset link generated.",
      devResetLink: process.env.NODE_ENV !== "production" ? resetLink : undefined,
    };
  } catch (err: any) {
    return { success: false, error: err.message || "Failed to request password reset." };
  }
}

export async function resetPasswordWithToken(token: string, newPassword: string) {
  try {
    if (!token || newPassword.length < 6) {
      return { success: false, error: "Invalid token or password shorter than 6 characters." };
    }

    await dbConnect();
    const db = mongoose.connection.db;
    if (!db) throw new Error("Database connection unavailable.");

    const user = await db.collection("users").findOne({
      resetToken: token,
      resetTokenExpiry: { $gt: new Date() },
    });

    if (!user) {
      return { success: false, error: "Reset link is invalid or has expired." };
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);

    await db.collection("users").updateOne(
      { _id: user._id },
      {
        $set: { password: hashedPassword },
        $unset: { resetToken: "", resetTokenExpiry: "" },
      }
    );

    return { success: true };
  } catch (err: any) {
    return { success: false, error: err.message || "Password reset failed." };
  }
}

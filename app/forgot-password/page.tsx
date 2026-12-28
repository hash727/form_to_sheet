"use client";

import React, { useState } from "react";
import Link from "next/link";
import { requestPasswordReset } from "@/app/actions/authActions";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [devLink, setDevLink] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    setMessage("");
    setDevLink("");

    const res = await requestPasswordReset(email);
    setLoading(false);

    if (res.success) {
      setMessage(res.message || "Reset link generated.");
      if (res.devResetLink) setDevLink(res.devResetLink);
    } else {
      setError(res.error || "Unable to process request.");
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4 font-sans text-slate-900">
      <div className="max-w-md w-full bg-white border border-slate-200 rounded-lg p-6 shadow-sm">
        <h1 className="text-xl font-bold mb-1">Reset Your Password</h1>
        <p className="text-xs text-slate-500 mb-5">Enter your registered email to receive a reset link.</p>

        {error && (
          <div className="mb-4 p-2.5 text-xs bg-red-50 border border-red-200 text-red-700 rounded">
            {error}
          </div>
        )}

        {message && (
          <div className="mb-4 p-2.5 text-xs bg-emerald-50 border border-emerald-200 text-emerald-700 rounded space-y-1">
            <p>{message}</p>
            {devLink && (
              <a href={devLink} className="block font-semibold underline break-all">
                Open Dev Reset Link
              </a>
            )}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full text-sm px-3 py-2 border border-slate-200 rounded-md"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-slate-900 text-white text-xs font-semibold py-2.5 rounded-md hover:bg-slate-800 disabled:bg-slate-400"
          >
            {loading ? "Generating link..." : "Send Reset Link"}
          </button>
        </form>

        <p className="text-xs text-center text-slate-500 mt-5">
          Remembered your password?{" "}
          <Link href="/login" className="font-semibold text-slate-900 underline">
            Back to Sign In
          </Link>
        </p>
      </div>
    </div>
  );
}

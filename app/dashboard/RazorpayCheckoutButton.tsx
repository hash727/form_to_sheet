"use client";

import React, { useState } from "react";
import Script from "next/script"; // Next.js script loading primitives [0.1.17]

export default function RazorpayCheckoutButton({ amountInRupees }: { amountInRupees: number }) {
  const [loading, setLoading] = useState(false);
  const [sdkLoaded, setSdkLoaded] = useState(false);

  async function handlePayment() {
    // 💡 Gatecheck protection: Ensure the Razorpay engine is compiled before execution
    if (!sdkLoaded || !(window as any).Razorpay) {
      alert("❌ Razorpay checkout engine is still initializing or blocked by your browser extensions. Please use an Incognito tab and pause your adblockers.");
      return;
    }

    setLoading(true);

    try {
      // Step A: Contact your clean server SDK route handler instantly [0.1.17]
      const response = await fetch("/api/billing/checkout", { method: "POST" });
      const data = await response.json();

      if (!response.ok || !data.success) {
        alert("Billing Handshake Error: " + (data.error || "Failed to establish checkout parameters."));
        setLoading(false);
        return;
      }

      // Step B: Build standard options payload utilizing the backend subscription ID [0.1.17, 0.1.21]
      const options = {
        key: data.razorpayKeyId,
        subscription_id: data.subscriptionId, // 👈 Links transaction tightly to recurring e-mandates [0.1.17, 0.1.21]
        name: "FormToSheet Premium",
        description: "Unlock Unlimited Connected Webhook Pipelines",
        image: "https://nextjs.org",
        
        config: {
          id: "config_U94QzfPOjYJOBm" // Enforces your dashboard method filters
        },
        
        prefill: {
          name: "SaaS Premium User",
          email: "billing@your-saas.com",
          // method: "upi" // Pre-routes past manual spaces validation forms [0.1.21]
        },
        handler: async function (paymentResponse: any) {
          // Triggered on active success checkpoint [0.1.17, 0.1.21]
          alert(`✨ Subscription mandating captured! ID: ${paymentResponse.razorpay_subscription_id}`);
          
          // Import your server action database upgrade trigger dynamically here
          const { simulateSandboxUpgrade } = await import("./actions");
          await simulateSandboxUpgrade();
          
          window.location.reload();
        },
        modal: {
          ondismiss: function() {
            setLoading(false); // Clean button states if user closes panel manually [0.1.21]
          }
        },
        theme: { color: "#0f172a" },
      };

      const paymentWindowInstance = new (window as any).Razorpay(options);
      paymentWindowInstance.open();

    } catch (err: any) {
      alert("Gateway client initialization boundary error: " + err.message);
      setLoading(false);
    }
  }

  return (
    <>
      {/* 💡 THE CDN INJECTOR: Targets absolute core library destination file paths [0.1.17, 0.1.21] */}
      <Script
        src="https://checkout.razorpay.com/v1/checkout.js"
        strategy="afterInteractive"
        onLoad={() => setSdkLoaded(true)}
        onError={() => console.error("Razorpay SDK script injection dropped by network context.")}
      />

      <button
        onClick={handlePayment}
        disabled={loading}
        className="bg-amber-600 text-white font-semibold text-xs px-4 py-2.5 rounded-md hover:bg-amber-700 transition-all shadow-sm disabled:bg-slate-400 disabled:cursor-not-allowed"
      >
        {loading ? "Opening Secure Payment Gateway..." : `Upgrade to PRO (₹${amountInRupees})`}
      </button>
    </>
  );
}
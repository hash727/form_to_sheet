"use client";

import React, { useState } from "react";

export default function UpgradeModal({ currentPlan }: { currentPlan: string }) {
  const [loading, setLoading] = useState(false);

  // Dynamically load the client-side checkout asset layer smoothly
  const loadRazorpayLibrary = () => {
    return new Promise((resolve) => {
      if ((window as any).Razorpay) {
        resolve(true);
        return;
      }
      const script = document.createElement("script");

      // script.src = "https://razorpay.com";
      script.src = "https://checkout.razorpay.com/v1/checkout.js";
      
      script.async = true;
      script.onload = () => resolve(true);
      script.onerror = () => resolve(false);
      document.head.appendChild(script);
    });
  };

  async function handleCheckout() {
    setLoading(true);

    const isLoaded = await loadRazorpayLibrary();
    if (!isLoaded) {
      alert("❌ Razorpay payment gateway could not initialize. Please turn off your adblocker extensions.");
      setLoading(false);
      return;
    }

    try {
      // 1. Fetch metadata configuration block from Next.js server instantly
      const response = await fetch("/api/billing/checkout", { method: "POST" });
      const data = await response.json();

      if (!response.ok || !data.success) {
        alert("Handshake Error: " + (data.error || "Failed to establish checkout params."));
        setLoading(false);
        return;
      }

      // 2. Open Razorpay Checkout overlay window directly from the browser window!
      const options = {
        key: data.razorpayKeyId,
        plan_id: data.planId, // 👈 Passing the plan_id directly forces a clean client-side subscription initialization [1.3.2]
        name: "FormToSheet Premium",
        description: "Unlock Unlimited Connected Form Endpoints",
        image: "https://nextjs.org",
        prefill: {
          email: data.userEmail,
        },
        handler: async function (paymentResponse: any) {
          alert("✨ Payment Confirmed! Simulating dashboard premium upgrade state...");
          
          // Triggers our local database action flag to switch their user account status to PRO
          const { simulateSandboxUpgrade } = await import("./actions");
          await simulateSandboxUpgrade();
          
          window.location.reload();
        },
        modal: {
          ondismiss: function() {
            setLoading(false);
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

  if (currentPlan === "PRO") {
    return (
      <div className="bg-gradient-to-r from-amber-50 to-orange-50 border border-amber-200 rounded-lg p-4 flex justify-between items-center text-slate-900 font-sans shadow-sm mb-6">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-amber-700 bg-amber-100 px-2 py-0.5 rounded border border-amber-200">PRO Plan Active</span>
          <p className="text-sm font-medium mt-1">Thank you for supporting FormToSheet! You have unlimited webhook access.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white border border-slate-200 rounded-lg p-5 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 text-slate-900 font-sans shadow-sm mb-6">
      <div>
        <h3 className="font-bold text-base tracking-tight text-slate-800">Unlock Premium Automated Infrastructure</h3>
        <p className="text-xs text-slate-500 mt-0.5">Upgrade to **PRO** to deploy unlimited endpoints, customize headers, and download performance reports.</p>
      </div>
      <div className="flex items-center gap-4 w-full md:w-auto justify-between md:justify-end border-t md:border-t-0 pt-3 md:pt-0 border-slate-100">
        <div className="text-left md:text-right">
          <span className="text-xl font-extrabold text-slate-900">₹499</span>
          <span className="text-xs text-slate-400"> / month</span>
        </div>
        <button
          onClick={handleCheckout}
          disabled={loading}
          className="bg-slate-900 text-white hover:bg-slate-800 text-xs font-semibold px-4 py-2.5 rounded-md transition-all shadow-sm disabled:bg-slate-400"
        >
          {loading ? "Opening Secure Payment Gateway..." : "Upgrade to PRO"}
        </button>
      </div>
    </div>
  );
}

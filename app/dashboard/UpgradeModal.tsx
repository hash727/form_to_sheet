"use client";

import React, { useMemo, useState } from "react";
import Script from "next/script";
import { cancelUserSubscription } from "./actions";
import { useRouter } from "next/navigation";

interface UpgradeModalProps {
  currentPlan: string;
  subscriptionStatus?: string;
  currentPeriodEnd?: string | null;
  cancelledAt?: string | null;
  mandateFailed?:boolean;
  totalSheetsCount?: number;
}

export default function UpgradeModal({
  currentPlan,
  subscriptionStatus = "active",
  currentPeriodEnd,
  cancelledAt,
  mandateFailed = false,
  totalSheetsCount = 1,
}: UpgradeModalProps) {
  const [loading, setLoading] = useState(false);
  const [sdkLoaded, setSdkLoaded] = useState(false);
  const [manageOpen, setManageOpen] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [retaining, setRetaining] = useState(false);

  const router = useRouter();

  const formattedEndDate = currentPeriodEnd
    ? new Date(currentPeriodEnd).toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      })
    : null;
  
    const formattedCancelledAt = cancelledAt
    ? new Date(cancelledAt).toLocaleString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      })
    : null;
  
    // Detailed elapsed duration & fee tier breakdown
  const retentionDetails = useMemo(() => {
    if (!cancelledAt) {
      return {
        days: 0,
        hours: 0,
        minutes: 0,
        elapsedText: "Just cancelled",
        fee: 0,
        tierTitle: "Free Grace Window (Days 0–15)",
        urgencyNote: "15 days remaining to retain for ₹0 before ₹50 activation fee applies.",
      };
    }

    const diffMs = Math.max(0, Date.now() - new Date(cancelledAt).getTime());
    const totalMinutes = Math.floor(diffMs / (1000 * 60));
    const days = Math.floor(totalMinutes / (60 * 24));
    const hours = Math.floor((totalMinutes % (60 * 24)) / 60);
    const minutes = totalMinutes % 60;

    const elapsedText = `${days}d ${hours}h ${minutes}m ago`;

    if (days <= 15) {
      const daysLeftForFree = Math.max(0, 15 - days);
      return {
        days,
        hours,
        minutes,
        elapsedText,
        fee: 0,
        tierTitle: "Free Grace Window (₹0 Fee)",
        urgencyNote:
          daysLeftForFree === 0
            ? "Last day for ₹0 free retention! Tomorrow the activation fee increases to ₹50."
            : `${daysLeftForFree} day(s) left to retain for ₹0 before the ₹50 activation fee applies.`,
      };
    }

    if (days <= 22) {
      const daysLeftFor50 = Math.max(0, 22 - days);
      return {
        days,
        hours,
        minutes,
        elapsedText,
        fee: 50,
        tierTitle: "Standard Reactivation Tier (₹50 Fee)",
        urgencyNote:
          daysLeftFor50 === 0
            ? "Last day at ₹50! Tomorrow the activation fee increases to ₹100."
            : `${daysLeftFor50} day(s) left at ₹50 before the fee increases to ₹100.`,
      };
    }

    return {
      days,
      hours,
      minutes,
      elapsedText,
      fee: 100,
      tierTitle: "Late Reactivation Tier (₹100 Fee)",
      urgencyNote:
        "Retain now to lock in your ₹499/mo Limited Offer price (regularly ₹799/mo) before your cycle ends.",
    };
  }, [cancelledAt]);

  // async function handlePayment() {
  //   if (!sdkLoaded || !(window as any).Razorpay) {
  //     alert("Razorpay checkout is still loading or blocked by an adblocker. Try Incognito mode.");
  //     return;
  //   }

  //   setLoading(true);

  //   try {
  //     const response = await fetch("/api/billing/checkout", { method: "POST" });
  //     const data = await response.json();

  //     if (!response.ok || !data.success) {
  //       alert("Billing Handshake Error: " + (data.error || "Failed to initialize checkout."));
  //       setLoading(false);
  //       return;
  //     }

  //     const options = {
  //       key: data.razorpayKeyId,
  //       subscription_id: data.subscriptionId,
  //       name: "FormToSheet PRO",
  //       description: "Unlimited Google Sheets Workspaces (₹499/mo)",
  //       config: {
  //         id: "config_U94QzfPOjYJOBm",
  //       },
  //       prefill: {
  //         email: data.userEmail || "",
  //         method: "upi",
  //       },
  //       handler: async function () {
  //         const { simulateSandboxUpgrade } = await import("./actions");
  //         await simulateSandboxUpgrade();
  //         window.location.reload();
  //       },
  //       modal: {
  //         handleback: false,
  //         ondismiss: function () {
  //           setLoading(false);
  //         },
  //       },
  //       theme: { color: "#4f46e5" },
  //     };

  //     const rzp = new (window as any).Razorpay(options);
  //     rzp.open();
  //   } catch (err: any) {
  //     alert("Gateway initialization error: " + err.message);
  //     setLoading(false);
  //   }
  // }

  async function handlePayment() {
    if (!(window as any).Razorpay) {
      alert("Razorpay checkout is still loading or blocked by an adblocker. Try Incognito mode.");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch("/api/billing/checkout", { method: "POST" });
      const data = await response.json();

      if (!response.ok || !data.success) {
        alert("Billing Handshake Error: " + (data.error || "Failed to initialize checkout."));
        setLoading(false);
        return;
      }

      const options = {
        key: data.razorpayKeyId,
        subscription_id: data.subscriptionId,
        name: "FormToSheet PRO",
        description: "Unlimited Google Sheets Workspaces (₹499/mo)",
        config: {
          id: "config_U94QzfPOjYJOBm",
        },
        prefill: {
          email: data.userEmail || "",
          // method: "upi",
        },
        handler: async function (res: any) {
          try {
            const verifyRes = await fetch("/api/billing/verify", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                razorpay_payment_id: res.razorpay_payment_id,
                razorpay_subscription_id: res.razorpay_subscription_id,
                razorpay_signature: res.razorpay_signature,
                isRetention: false,
              }),
            });

            const verifyData = await verifyRes.json();
            setLoading(false);

            if (verifyData.success) {
              router.refresh();
            } else {
              alert("Verification warning: " + (verifyData.error || "Please refresh the page."));
              window.location.reload();
            }
          } catch {
            setLoading(false);
            window.location.reload();
          }
        },
        modal: {
          handleback: false,
          ondismiss: function () {
            setLoading(false);
          },
        },
        theme: { color: "#4f46e5" },
      };

      const rzp = new (window as any).Razorpay(options);
      rzp.open();
    } catch (err: any) {
      alert("Gateway initialization error: " + err.message);
      setLoading(false);
    }
  }


  async function handleCancelMandate() {
    setCancelling(true);
    const res = await cancelUserSubscription();
    setCancelling(false);

    if (res.success) {
      setManageOpen(false);
      router.refresh();
    } else {
      alert(res.error || "Failed to cancel subscription.");
    }
  }

  async function handleRetainSubscription() {
    setRetaining(true);

    try {
      const res = await fetch("/api/billing/retain", { method: "POST" });
      const data = await res.json();

      if (!res.ok || !data.success) {
        alert(data.error || "Unable to retain subscription.");
        setRetaining(false);
        return;
      }

      // Case A: Retained within 15 days (₹0 fee) -> immediately reactivated!
      if (data.freeRetained) {
        setRetaining(false);
        setManageOpen(false);
        router.refresh();
        return;
      }

      // Case B: Days 16–22 (₹50) or Day 23+ (₹100) -> open Razorpay for activation fee + mandate
      if (!(window as any).Razorpay) {
        alert("Razorpay SDK not loaded. Disable adblockers and retry.");
        setRetaining(false);
        return;
      }

      const options = {
        key: data.razorpayKeyId,
        subscription_id: data.subscriptionId,
        name: "FormToSheet PRO Retention",
        description: `Reactivation Fee: ₹${data.feeInRupees} (Next ₹499 renewal on ${formattedEndDate || "next cycle"})`,
        prefill: { 
          email: data.userEmail || "", 
          // method: "upi" 
        },
        // handler: async function (response: any) {
        //   setRetaining(false);
        //   setManageOpen(false);
        //   window.location.reload();
        // },
        handler: async function (response: any) {
          const verifyRes = await fetch("/api/billing/verify", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_subscription_id: response.razorpay_subscription_id,
              razorpay_signature: response.razorpay_signature,
              isRetention: true,
            }),
          });

          const verifyData = await verifyRes.json();
          setRetaining(false);
          setManageOpen(false);

          if (verifyData.success) {
            router.refresh();
          } else {
            alert("Verification warning: " + (verifyData.error || "Please refresh the page."));
            window.location.reload();
          }
        },
        modal: {
          handleback: false,
          ondismiss: function () {
            setRetaining(false);
          },
        },
        theme: { color: "#4f46e5" },
      };

      const rzp = new (window as any).Razorpay(options);
      rzp.open();
    } catch (err: any) {
      alert("Retention error: " + err.message);
      setRetaining(false);
    }
  }


  if (currentPlan === "PRO") {
    const isCancelling = subscriptionStatus === "cancelling";
    const extraSheetsCount = Math.max(0, totalSheetsCount - 1);

    return (
      <>

         {/* Keep Razorpay SDK loaded here too so "Retry with UPI / Another Card" works */}
         <Script
          src = "https://checkout.razorpay.com/v1/checkout.js"
          strategy="afterInteractive"
          onLoad={() => setSdkLoaded(true)}
        />

        <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 border border-indigo-500/30 rounded-xl p-4 sm:p-5 flex flex-wrap justify-between items-center gap-4 text-white shadow-md">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-amber-300 bg-amber-500/15 px-2.5 py-0.5 rounded-full border border-amber-400/30">
                ✦ PRO Unlimited Active
              </span>
              {isCancelling ? (
                <span className="text-[11px] font-semibold text-rose-300 bg-rose-500/15 px-2.5 py-0.5 rounded-full border border-rose-400/30">
                  Auto-Debit Cancelled {formattedEndDate ? `(Access until ${formattedEndDate})` : ""}
                </span>
              ) : (
                formattedEndDate && (
                  <span className="text-xs text-indigo-200">
                    Next renewal: <strong>{formattedEndDate}</strong>
                  </span>
                )
              )}
            </div>
            <p className="text-xs text-slate-300">
              You have unlimited Google Sheet forms, pivoted analytics, and public QR sharing.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setManageOpen(true)}
            className="text-xs font-semibold px-3.5 py-2 rounded-lg border border-indigo-400/30 bg-white/10 hover:bg-white/20 text-white transition-colors"
          >
            Manage Subscription
          </button>
        </div>

         {/* 👇 INSERT THE MANDATE FAILED BANNER RIGHT HERE 👇 */}
         {mandateFailed && (
            <div className="mt-3 bg-amber-500/15 border border-amber-400/40 rounded-lg p-3.5 flex flex-wrap items-center justify-between gap-3 text-xs text-amber-100">
              <div className="space-y-0.5">
                <p className="font-bold text-amber-300">
                  ⚠ Card Recurring Mandate Not Supported by Bank
                </p>
                <p className="text-slate-200">
                  Your initial payment succeeded and PRO remains active until{" "}
                  <strong>{formattedEndDate || "your cycle end date"}</strong>, but your card issuer rejected recurring auto-debit. Please re-register using <strong>UPI AutoPay</strong> or another bank card.
                </p>
              </div>
              <button
                type="button"
                onClick={handlePayment}
                disabled={loading}
                className="bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold px-3.5 py-2 rounded-lg transition-colors shrink-0"
              >
                {loading ? "Opening..." : "Retry with UPI / Another Card"}
              </button>
            </div>
          )}

        {/* Manage / Cancel / Retain Subscription Modal */}
        {manageOpen && (
          <div
            className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
            onClick={() => setManageOpen(false)}
          >
            <div
              className="bg-white border border-slate-200 rounded-xl max-w-md w-full p-6 shadow-xl text-slate-900 space-y-4"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex justify-between items-start">
                <div>
                  <h3 className="text-base font-bold text-slate-900">Manage PRO Subscription</h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Plan: <strong>PRO Unlimited (&#8377;499 / month)</strong>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setManageOpen(false)}
                  className="text-slate-400 hover:text-slate-700 text-sm font-bold px-1.5"
                >
                  &#10005;
                </button>
              </div>

              <div className="bg-slate-50 border border-slate-200 rounded-lg p-3.5 text-xs space-y-1.5 text-slate-700">
                <p>
                  <strong>Mandate Status:</strong>{" "}
                  {isCancelling ? "Scheduled for cancellation" : "Active Monthly Auto-Debit"}
                </p>
                {formattedEndDate && (
                  <p>
                    <strong>Current Billing Cycle Ends:</strong> {formattedEndDate}
                  </p>
                )}

              {isCancelling ? (
                <div className="space-y-3.5 text-xs">
                  {/* 1. Exact Cancellation Timeline Card */}
                  <div className="bg-rose-50/70 border border-rose-200 rounded-lg p-3.5 space-y-1.5">
                    <div className="flex justify-between items-center">
                      <span className="font-bold text-rose-800 uppercase text-[11px]">
                        Cancellation Timeline
                      </span>
                      <span className="font-mono font-bold text-rose-700 bg-white px-2 py-0.5 rounded border border-rose-200">
                        Elapsed: {retentionDetails.elapsedText}
                      </span>
                    </div>
                    {formattedCancelledAt && (
                      <p className="text-slate-700">
                        <strong>Cancelled On:</strong> {formattedCancelledAt}
                      </p>
                    )}
                    {formattedEndDate && (
                      <p className="text-slate-700">
                        <strong>PRO Access Expires On:</strong> {formattedEndDate}
                      </p>
                    )}
                    <p className="text-rose-700 font-medium pt-0.5">
                      ⏱ {retentionDetails.urgencyNote}
                    </p>
                  </div>

                  {/* 2. What You Keep by Retaining (Loss Aversion / Value Highlight) */}
                  <div className="bg-indigo-50/60 border border-indigo-100 rounded-lg p-3.5 space-y-2">
                    <p className="font-bold text-indigo-950">
                      Why Retain Your PRO Membership Today?
                    </p>
                    <ul className="space-y-1 text-slate-700">
                      <li>
                        ✓ <strong>Keep All {totalSheetsCount} Connected Sheet(s) Active:</strong>{" "}
                        {extraSheetsCount > 0
                          ? `Without PRO, ${extraSheetsCount} of your sheet(s) & public QR links will automatically pause on ${formattedEndDate || "expiry"}.`
                          : "Continue creating unlimited sheets for branches, staff, and workflows."}
                      </li>
                      <li>
                        ✓ <strong>Protect Your ₹499/mo Discounted Rate:</strong> If your plan expires, re-subscribing later may be billed at the standard <strong>₹799/mo</strong> rate.
                      </li>
                      <li>
                        ✓ <strong>No Double Billing:</strong> You are <strong>not</strong> charged ₹499 again today—your next ₹499 renewal stays scheduled for <strong>{formattedEndDate || "next cycle"}</strong>.
                      </li>
                    </ul>
                  </div>

                  {/* 3. Transparent Retention Fee Tier Table */}
                  <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 space-y-1.5">
                    <p className="font-bold text-slate-800 text-[11px] uppercase">
                      Activation Charge Schedule
                    </p>
                    <div className="grid grid-cols-3 gap-1.5 text-[11px] text-center">
                      <div
                        className={`p-2 rounded border ${
                          retentionDetails.fee === 0
                            ? "bg-emerald-50 border-emerald-400 font-bold text-emerald-900"
                            : "bg-white border-slate-200 text-slate-500"
                        }`}
                      >
                        <div>Days 0–15</div>
                        <div className="text-sm font-extrabold mt-0.5">₹0 (Free)</div>
                      </div>
                      <div
                        className={`p-2 rounded border ${
                          retentionDetails.fee === 50
                            ? "bg-amber-50 border-amber-400 font-bold text-amber-900"
                            : "bg-white border-slate-200 text-slate-500"
                        }`}
                      >
                        <div>Days 16–22</div>
                        <div className="text-sm font-extrabold mt-0.5">₹50 Fee</div>
                      </div>
                      <div
                        className={`p-2 rounded border ${
                          retentionDetails.fee === 100
                            ? "bg-rose-50 border-rose-400 font-bold text-rose-900"
                            : "bg-white border-slate-200 text-slate-500"
                        }`}
                      >
                        <div>Day 23+</div>
                        <div className="text-sm font-extrabold mt-0.5">₹100 Fee</div>
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="bg-slate-50 border border-slate-200 rounded-lg p-3.5 text-xs space-y-1.5 text-slate-700">
                  <p>
                    <strong>Mandate Status:</strong> Active Monthly Auto-Debit
                  </p>
                  {formattedEndDate && (
                    <p>
                      <strong>Next Billing Date:</strong> {formattedEndDate}
                    </p>
                  )}
                  <p className="text-slate-500 pt-1">
                    If you cancel, you will keep full PRO access until the end of your current billing period and will never be charged again.
                  </p>
                </div>
              )}

              <div className="flex justify-end gap-2.5 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setManageOpen(false)}
                  className="text-xs font-semibold px-4 py-2 rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-50"
                >
                  Close
                </button>

                {isCancelling ? (
                  <button
                    type="button"
                    disabled={retaining}
                    onClick={handleRetainSubscription}
                    className="text-xs font-bold px-5 py-2.5 rounded-lg bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white shadow-md shadow-emerald-500/20 disabled:opacity-50"
                  >
                    {retaining
                      ? "Processing..."
                      : retentionDetails.fee === 0
                      ? "✦ Retain Subscription Now (Free)"
                      : `✦ Retain Subscription (Pay ₹${retentionDetails.fee} Activation)`}
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={cancelling}
                    onClick={handleCancelMandate}
                    className="text-xs font-semibold px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-700 text-white disabled:bg-slate-400"
                  >
                    {cancelling ? "Cancelling Mandate..." : "Cancel Auto-Renewal"}
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
        )}
      </>
    );
  }

  return (
    <>
      <Script
        // src="https://razorpay.com"
        src = "https://checkout.razorpay.com/v1/checkout.js"
        strategy="afterInteractive"
        onLoad={() => setSdkLoaded(true)}
      />

      <div className="bg-white border border-indigo-100 rounded-xl p-5 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 shadow-sm">
        <div>
          <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-700 bg-indigo-50 px-2.5 py-0.5 rounded-full border border-indigo-200">
            Upgrade Available
          </span>
          <h3 className="font-bold text-base tracking-tight text-slate-900 mt-1.5">
            Unlock Unlimited Google Sheet Workspaces
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Upgrade to <strong>PRO</strong> to connect unlimited sheets across teams, branches, and workflows.
          </p>
        </div>

        <div className="flex items-center gap-4 w-full md:w-auto justify-between md:justify-end border-t md:border-t-0 pt-3 md:pt-0 border-slate-100">
        <span className="text-lg font-bold text-slate-400 line-through decoration-rose-500 decoration-2">
                    &#8377;799/-
                  </span>
                  <span className="text-3xl font-extrabold text-indigo-900">
                    &#8377;499/-
                  </span>
                  <span className="text-xs font-normal text-indigo-300">/ month</span>
          <button
            onClick={handlePayment}
            disabled={loading}
            className="bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white text-xs font-semibold px-5 py-2.5 rounded-lg transition-all shadow-sm shadow-indigo-500/25 disabled:from-slate-400 disabled:to-slate-400"
          >
            {loading ? "Opening Secure Gateway..." : "✦ Upgrade to PRO"}
          </button>
        </div>
      </div>
    </>
  );
}

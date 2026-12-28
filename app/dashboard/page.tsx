import React, { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { auth, signOut } from "@/auth";
import { dbConnect } from "@/lib/db";
import { FormEndpoint } from "@/models/FormEndpoints";
import mongoose from "mongoose";
import UpgradeModal from "./UpgradeModal";
import DashboardClientShell from "./DashboardClientShell";
import IdleTimeoutWatcher from "./IdleTimeoutWatcher";

async function DashboardContent() {
  await connection();
  const session = await auth();

  await dbConnect();
  const db = mongoose.connection.db;

  

  const userProfile = await db?.collection("users").findOne({
    email: session?.user?.email,
  });
  let currentPlan = userProfile?.plan || "FREE";

  if (currentPlan === "PRO" && userProfile?.currentPeriodEnd) {
    const graceCutoff = new Date(userProfile.currentPeriodEnd).getTime() + 3 * 24 * 60 * 60 * 1000;
    if (Date.now() > graceCutoff) {
      currentPlan = "FREE";
      await db?.collection("users").updateOne(
        { _id: userProfile._id },
        { $set: { plan: "FREE", subscriptionStatus: "expired" } }
      );
    }
  }

  const rawEndpoints = await FormEndpoint.find({
    userId: session?.user?.id,
  })
    .sort({ createdAt: 1 })
    .lean();

  const endpoints = rawEndpoints.map((ep: any) => ({
    ...ep,
    _id: ep._id.toString(),
    isPrimary: Boolean(ep.isPrimary),
    dropdownOptions: ep.dropdownOptions
      ? (Object.fromEntries(Object.entries(ep.dropdownOptions)) as Record<string, string[]>)
      : {},
  }));

  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  const userInitial = (session?.user?.email?.[0] || "U").toUpperCase();

  return (
    <>
      <IdleTimeoutWatcher idleMinutes={15} />
      {/* Sleek AI-Inspired Dark Command Bar */}
      <header className="sticky top-0 z-30 bg-slate-950/95 backdrop-blur-md border-b border-slate-800 text-white shadow-lg">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 py-3.5 flex flex-wrap justify-between items-center gap-4">
          <div className="flex items-center gap-3">
            <Link href="/" className="flex items-center gap-2.5 group">
              <span className="w-8 h-8 rounded-lg bg-gradient-to-br from-indigo-500 via-violet-500 to-emerald-400 flex items-center justify-center font-extrabold text-sm text-white shadow-md shadow-indigo-500/30">
                F
              </span>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-base font-bold tracking-tight text-white">
                    FormToSheet
                  </span>
                  <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-400/30">
                    Workspace
                  </span>
                </div>
                <p className="text-[11px] text-slate-400 hidden sm:block">
                  Real-time Google Sheets Sync &amp; Analytics Engine
                </p>
              </div>
            </Link>
          </div>

          <div className="flex items-center gap-3">
            {/* Plan Pill */}
            <span
              className={`text-[11px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full border ${
                currentPlan === "PRO"
                  ? "bg-amber-500/15 text-amber-300 border-amber-400/30"
                  : "bg-slate-800 text-slate-300 border-slate-700"
              }`}
            >
              {currentPlan === "PRO" ? "✦ PRO Active" : "Free Tier"}
            </span>

            {/* User Pill */}
            <div className="hidden md:flex items-center gap-2 bg-slate-900 border border-slate-800 rounded-full pl-1.5 pr-3 py-1">
              <span className="w-6 h-6 rounded-full bg-gradient-to-tr from-indigo-600 to-cyan-500 text-[11px] font-bold flex items-center justify-center text-white">
                {userInitial}
              </span>
              <span className="text-xs text-slate-300 font-medium">
                {session?.user?.email}
              </span>
            </div>

            <form
              action={async () => {
                "use server";
                await signOut({ redirectTo: "/login" });
              }}
            >
              <button
                type="submit"
                className="text-xs font-semibold px-3.5 py-1.5 rounded-lg border border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800 hover:text-white transition-all"
              >
                Sign Out
              </button>
            </form>
          </div>
        </div>
      </header>

      {/* Main Workspace Area */}
      <main className="max-w-7xl mx-auto px-4 sm:px-8 py-8 space-y-6">
        <UpgradeModal 
          currentPlan={currentPlan} 
          subscriptionStatus={userProfile?.subscriptionStatus || "active"}
          currentPeriodEnd={
            userProfile?.currentPeriodEnd
              ? new Date(userProfile.currentPeriodEnd).toString()
              : null
          }
          cancelledAt={
            userProfile?.cancelledAt
              ? new Date(userProfile.cancelledAt).toISOString()
              : null
          }
          mandateFailed={!!userProfile?.mandateFailed}
          totalSheetsCount={endpoints.length}
        />
        <DashboardClientShell 
          endpoints={endpoints} 
          appUrl={appUrl} 
          currentPlan={currentPlan}
        />
      </main>
    </>
  );
}

export default function DashboardPage() {
  return (
    <div className="min-h-screen bg-slate-50 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-indigo-50/70 via-slate-50 to-slate-100 text-slate-900 font-sans">
      <Suspense
        fallback={
          <div className="min-h-screen flex items-center justify-center">
            <div className="flex items-center gap-2.5 bg-white px-5 py-3 rounded-full border border-slate-200 shadow-sm text-xs font-semibold text-slate-600">
              <span className="w-2.5 h-2.5 rounded-full bg-indigo-600 animate-ping" />
              Initializing FormToSheet Workspace...
            </div>
          </div>
        }
      >
        <DashboardContent />
      </Suspense>
    </div>
  );
}

import React, { Suspense } from "react";
import Link from "next/link";
import { auth, signOut } from "@/auth";
import UseCaseShowcase from "./UseCaseShowcase";
import PublicOnboardingDemo from "./PublicOnboardingDemo";

async function NavAuthControls() {
  const session = await auth();
  const isLoggedIn = !!session?.user;
  const userInitial = (session?.user?.email?.[0] || "U").toUpperCase();

  if (isLoggedIn) {
    return (
      <div className="flex items-center gap-3">
        <div className="hidden sm:flex items-center gap-2 bg-slate-900 border border-slate-800 rounded-full pl-1.5 pr-3 py-1">
          <span className="w-6 h-6 rounded-full bg-gradient-to-tr from-indigo-600 to-cyan-500 text-[11px] font-bold flex items-center justify-center text-white">
            {userInitial}
          </span>
          <span className="text-xs text-slate-300 font-medium">
            {session.user?.email}
          </span>
        </div>

        <Link
          href="/dashboard"
          className="text-xs font-semibold bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white px-4 py-2 rounded-lg shadow-sm shadow-indigo-500/25 transition-all"
        >
          Go to Dashboard &rarr;
        </Link>

        <form
          action={async () => {
            "use server";
            await signOut({ redirectTo: "/" });
          }}
        >
          <button
            type="submit"
            className="text-xs font-semibold px-3 py-2 rounded-lg border border-slate-700 bg-slate-900 text-slate-300 hover:bg-slate-800 hover:text-white transition-colors"
          >
            Sign Out
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-3">
      <Link
        href="/login"
        className="text-xs font-semibold text-slate-300 hover:text-white px-2.5 py-1.5 transition-colors"
      >
        Sign In
      </Link>
      <Link
        href="/register"
        className="text-xs font-semibold bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white px-4 py-2 rounded-lg shadow-sm shadow-indigo-500/25 transition-all"
      >
        Start Free
      </Link>
    </div>
  );
}

async function HeroCtaButtons() {
  const session = await auth();
  const isLoggedIn = !!session?.user;

  return (
    <div className="flex flex-wrap gap-3 pt-2">
      <Link
        href={isLoggedIn ? "/dashboard" : "/register"}
        className="bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white text-xs font-semibold px-6 py-3.5 rounded-lg shadow-md shadow-indigo-500/25 transition-all"
      >
        {isLoggedIn ? "Open Your Workspace →" : "Create Free Account"}
      </Link>
      <a
        href="#use-cases"
        className="bg-white border border-slate-300 text-slate-700 text-xs font-semibold px-6 py-3.5 rounded-lg hover:bg-indigo-50 hover:border-indigo-200 hover:text-indigo-700 transition-all"
      >
        Try Interactive Examples
      </a>
    </div>
  );
}

export default function HomePage() {
  return (
    <div className="min-h-screen bg-slate-50 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-indigo-50/80 via-slate-50 to-slate-100 text-slate-900 font-sans">
      {/* Matching Dark Slate-Indigo AI Command Bar */}
      <header className="sticky top-0 z-40 bg-slate-950/95 backdrop-blur-md border-b border-slate-800 text-white shadow-lg">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 py-3.5 flex justify-between items-center gap-4">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-lg bg-gradient-to-br from-indigo-500 via-violet-500 to-emerald-400 flex items-center justify-center font-extrabold text-sm text-white shadow-md shadow-indigo-500/30">
              F
            </span>
            <div className="flex items-center gap-2">
              <span className="text-base font-bold tracking-tight text-white">
                FormToSheet
              </span>
              <span className="hidden sm:inline-block text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-400/30">
                AI Sync Engine
              </span>
            </div>
          </Link>

          <nav
            aria-label="Primary Navigation"
            className="hidden md:flex items-center gap-6 text-xs font-semibold text-slate-300"
          >
            <a href="#use-cases" className="hover:text-white transition-colors">
              Use Cases
            </a>
            <a href="#features" className="hover:text-white transition-colors">
              Features
            </a>
            <a href="#how-it-works" className="hover:text-white transition-colors">
              How It Works
            </a>
            <a href="#pricing" className="hover:text-white transition-colors">
              Pricing
            </a>
          </nav>

          <Suspense
            fallback={
              <div className="h-8 w-32 rounded-lg bg-slate-800 animate-pulse" />
            }
          >
            <NavAuthControls />
          </Suspense>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-8 py-14 space-y-24">
        {/* 1. Hero Section */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-6 space-y-5">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider bg-indigo-50 text-indigo-700 border border-indigo-200 px-3 py-1 rounded-full">
              <span className="w-1.5 h-1.5 rounded-full bg-indigo-600" />
              Google Sheets &rarr; Live Web App
            </span>
            <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight leading-tight text-slate-900">
              Turn Any Google Sheet into a{" "}
              <span className="bg-gradient-to-r from-indigo-600 to-violet-600 bg-clip-text text-transparent">
                Live Form, Tracker &amp; Dashboard
              </span>
            </h1>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
              Manage{" "}
              <strong>
                sales leads, field service jobs, daily expenses, or student registrations
              </strong>{" "}
              without complex databases. Define custom columns, add dropdowns, edit rows
              inline, and export filtered reports in seconds.
            </p>

            <Suspense
              fallback={
                <div className="h-11 w-56 rounded-lg bg-slate-200 animate-pulse" />
              }
            >
              <HeroCtaButtons />
            </Suspense>

            <p className="text-xs text-slate-500">
              ✦ 100% data ownership &bull; Your rows stay directly inside your own Google Drive
            </p>
          </div>

          <div className="lg:col-span-6">
            <div className="bg-white p-3 rounded-2xl border border-indigo-100 border-t-4 border-t-indigo-600 shadow-lg">
              <img
                src="/images/hero-banner.png"
                alt="Mobile data entry form syncing directly to Google Sheets and analytics dashboard"
                className="w-full h-auto rounded-xl object-cover"
              />
            </div>
          </div>
        </section>

        {/* 2. Interactive Multi-Industry Examples */}
        <section id="use-cases" className="space-y-6">
          <div className="max-w-2xl">
            <span className="text-[11px] font-bold uppercase tracking-wider text-indigo-600">
              Live Interactive Sandbox
            </span>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight mt-1">
              Not Just Leads—Run Any Daily Workflow
            </h2>
            <p className="text-sm text-slate-600 mt-1.5">
              Switch between real-world templates below and test adding a row live. Every sheet
              adapts automatically to your Row 1 column headers.
            </p>
          </div>

          <UseCaseShowcase />
        </section>

        {/* 3. Feature Highlights + Workflow Banner */}
        <section id="features">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center bg-white border border-slate-200/90 border-t-4 border-t-indigo-600 rounded-2xl p-6 sm:p-8 shadow-sm">
            <div className="lg:col-span-5">
              <img
                src="/images/workflows-banner.png"
                alt="Four workflows including support tickets, expense logs, field service, and leads syncing into a spreadsheet"
                className="w-full h-auto rounded-xl border border-slate-100"
              />
            </div>
            <div className="lg:col-span-7 space-y-4">
              <h2 className="text-2xl font-bold tracking-tight text-slate-900">
                Everything You Need to Operate Without Spreadsheet Chaos
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                <div className="p-4 rounded-xl bg-gradient-to-br from-indigo-50/70 to-slate-50 border border-indigo-100">
                  <h3 className="text-xs font-bold uppercase text-indigo-950">
                    ✦ Custom Dropdown Builder
                  </h3>
                  <p className="text-xs text-slate-600 mt-1">
                    Prevent typos by turning any column into a structured dropdown menu for field teams.
                  </p>
                </div>
                <div className="p-4 rounded-xl bg-gradient-to-br from-indigo-50/70 to-slate-50 border border-indigo-100">
                  <h3 className="text-xs font-bold uppercase text-indigo-950">
                    ✦ Pivoted Summary Reports
                  </h3>
                  <p className="text-xs text-slate-600 mt-1">
                    Auto-group entries by Area, Department, or Status with instant row and column totals.
                  </p>
                </div>
                <div className="p-4 rounded-xl bg-gradient-to-br from-indigo-50/70 to-slate-50 border border-indigo-100">
                  <h3 className="text-xs font-bold uppercase text-indigo-950">
                    ✦ Public Links &amp; QR Codes
                  </h3>
                  <p className="text-xs text-slate-600 mt-1">
                    Share mobile form links or printable QR posters with field staff—no login needed.
                  </p>
                </div>
                <div className="p-4 rounded-xl bg-gradient-to-br from-indigo-50/70 to-slate-50 border border-indigo-100">
                  <h3 className="text-xs font-bold uppercase text-indigo-950">
                    ✦ Date Filters &amp; CSV Export
                  </h3>
                  <p className="text-xs text-slate-600 mt-1">
                    Filter by Today, Last 7 Days, or Custom Dates and export clean Excel-ready CSVs.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

                {/* 2.5 Interactive 4-Step Google Sheet Setup Slideshow (Emerald-Teal Theme) */}
        <section
          id="how-it-works"
          className="rounded-3xl bg-gradient-to-br from-emerald-50 via-teal-50/70 to-cyan-50/50 border border-emerald-200/80 p-6 sm:p-10 space-y-6 shadow-sm"
        >
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider bg-emerald-600 text-white px-3 py-1 rounded-full shadow-xs">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-200" />
              Setup in Under 2 Minutes
            </span>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 mt-2.5">
              Connect Any Google Sheet in{" "}
              <span className="bg-gradient-to-r from-emerald-700 to-teal-600 bg-clip-text text-transparent">
                4 Simple Steps
              </span>
            </h2>
            <p className="text-sm text-slate-600 mt-1.5">
              Click through the interactive walkthrough below—or hit <strong>Auto-Play</strong>—to see how your sheet links to FormToSheet with zero external plugins.
            </p>
          </div>

          <PublicOnboardingDemo />
        </section>


        {/* 4. Pricing Section */}
        <section id="pricing" className="space-y-8">
          <div className="text-center max-w-xl mx-auto">
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">
              Simple, Transparent Pricing
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 mt-1.5">
              Start free with one connected Google Sheet. Upgrade to PRO when you need unlimited
              sheets across teams or branches.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-4xl mx-auto">
            {/* Free Card */}
            <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm flex flex-col justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900">Free Starter</h3>
                <p className="text-3xl font-extrabold mt-2 text-slate-900">
                  &#8377;0 <span className="text-xs font-normal text-slate-400">/ month</span>
                </p>
                <p className="text-xs text-slate-500 mt-1">Ideal for solo operators and testing.</p>
                <ul className="mt-5 space-y-2.5 text-xs text-slate-600">
                  <li>&#10003; 1 Connected Google Sheet Workspace</li>
                  <li>&#10003; Custom Dropdown Field Builder</li>
                  <li>&#10003; Public Shareable Link &amp; QR Code</li>
                  <li>&#10003; Live Data Table, Date Filter &amp; CSV Export</li>
                </ul>
              </div>
              <Link
                href="/register"
                className="mt-6 block text-center border border-slate-300 text-slate-800 text-xs font-semibold py-2.5 rounded-lg hover:bg-slate-50 transition-colors"
              >
                Get Started Free
              </Link>
            </div>

            {/* PRO Card (Matching Dark Slate-Indigo Card with Limited Offer Pricing) */}
            <div className="bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950 text-white rounded-xl p-6 shadow-lg border border-indigo-500/30 flex flex-col justify-between relative overflow-hidden">
              <div>
                <div className="flex flex-wrap justify-between items-center gap-2">
                  <h3 className="text-base font-bold">PRO Unlimited</h3>
                  <span className="text-[11px] font-bold uppercase bg-gradient-to-r from-indigo-500 to-violet-500 text-white px-2.5 py-0.5 rounded-full">
                    ✦ Most Popular
                  </span>
                </div>

                {/* Limited Offer Urgency Banner */}
                <div className="mt-3 inline-flex items-center gap-1.5 bg-rose-500/15 border border-rose-500/35 text-rose-300 text-[11px] font-bold px-2.5 py-1 rounded-md">
                  <span className="w-1.5 h-1.5 rounded-full bg-rose-400 animate-ping" />
                  <span>LIMITED OFFER: Save 37% — Grab it before the offer ends!</span>
                </div>

                {/* Crossed-Out ₹799/- + Active ₹499/- Price */}
                <div className="mt-3 flex items-baseline gap-2.5">
                  <span className="text-lg font-bold text-slate-400 line-through decoration-rose-500 decoration-2">
                    &#8377;799/-
                  </span>
                  <span className="text-3xl font-extrabold text-white">
                    &#8377;499/-
                  </span>
                  <span className="text-xs font-normal text-indigo-300">/ month</span>
                </div>

                <p className="text-xs text-slate-400 mt-1.5">
                  For growing teams, agencies &amp; multi-branch operations.
                </p>

                <ul className="mt-5 space-y-2.5 text-xs text-slate-300">
                  <li>&#10003; Unlimited Connected Google Sheets</li>
                  <li>&#10003; Multi-Sheet Switcher &amp; Pivoted Analytics</li>
                  <li>&#10003; Inline Row Editing &amp; Deletion</li>
                  <li>&#10003; Priority Support &amp; Feature Updates</li>
                </ul>
              </div>

              <Link
                href="/dashboard"
                className="mt-6 block text-center bg-gradient-to-r from-indigo-500 to-violet-500 hover:from-indigo-400 hover:to-violet-400 text-white text-xs font-bold py-3 rounded-lg shadow-md shadow-indigo-500/25 transition-all"
              >
                Grab Limited Offer in Dashboard &rarr;
              </Link>
            </div>
          </div>
        </section>
      </main>

      {/* Matching Dark Footer */}
      <footer className="bg-slate-950 border-t border-slate-800 text-slate-400 mt-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 py-6 flex flex-wrap justify-between items-center gap-4 text-xs">
          <span>&copy; 2026 FormToSheet. Built for fast, no-code Google Sheets workflows.</span>
          <div className="flex gap-5">
            <Link href="/dashboard" className="hover:text-white transition-colors">
              Dashboard
            </Link>
            <Link href="/login" className="hover:text-white transition-colors">
              Sign In
            </Link>
            <Link href="/register" className="hover:text-white transition-colors">
              Register
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}

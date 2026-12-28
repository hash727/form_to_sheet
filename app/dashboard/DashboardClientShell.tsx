"use client";

import React, { useState, useEffect } from "react";
import GoogleSheetOnboarding from "./GoogleSheetOnBoarding";
import NewEndpointForm from "./NewEndpointForm";
import SheetSwitcherWorkspace from "./SheetSwitcherWorkspace";

interface EndpointItem {
  _id: string;
  name: string;
  googleAppsScriptUrl: string;
  columns: string[];
  dropdownOptions?: Record<string, string[]>;
  isPrimary?: boolean;
}

export default function DashboardClientShell({
  endpoints,
  appUrl,
  currentPlan = "FREE",
}: {
  endpoints: EndpointItem[];
  appUrl: string;
  currentPlan?: string;
}) {

  // Default selection to the user's primary sheet (or oldest sheet)
  const primaryEndpoint =
    endpoints.find((ep) => ep.isPrimary) || endpoints[0];
  const [selectedId, setSelectedId] = useState<string>(endpoints[0]?._id || "");
  const [showNewForm, setShowNewForm] = useState<boolean>(endpoints.length === 0);

  const isFreeLimitReached = currentPlan !== "PRO" && endpoints.length >= 1;

  useEffect(() => {
    if (endpoints.length > 0) {
      setShowNewForm(false);
    } else {
      setShowNewForm(true);
    }
  }, [endpoints.length]);

  const activeId = endpoints.some((ep) => ep._id === selectedId)
    ? selectedId
    : endpoints[0]?._id || "default";

  return (
    <div className="space-y-6">
      <GoogleSheetOnboarding
        endpoints={endpoints}
        selectedId={activeId}
        onSelect={setSelectedId}
      />

      {/* Section Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 bg-white/80 backdrop-blur border border-slate-200/80 rounded-xl px-5 py-3.5 shadow-sm">
        <div className="flex items-center gap-3">
          <span className="w-2 h-2 rounded-full bg-emerald-500 ring-4 ring-emerald-500/20" />
          <div>
            <h2 className="text-base font-bold tracking-tight text-slate-900">
              Connected Sheet Workspaces
            </h2>
            <p className="text-xs text-slate-500">
              {endpoints.length} {endpoints.length === 1 ? "sheet" : "sheets"} active &bull;{" "}
              {currentPlan === "PRO" ? "Unlimited PRO plan" : "Free plan (1 sheet limit)"}
            </p>
          </div>
        </div>

        {/* Show '+ Add New Sheet' ONLY if PRO or 0 sheets created; otherwise show PRO Upgrade prompt */}
        {isFreeLimitReached ? (
          <div className="flex items-center gap-2.5 bg-amber-50 border border-amber-200/90 text-amber-900 px-3.5 py-2 rounded-lg text-xs">
            <span className="font-bold text-amber-600">✦</span>
            <span>
              For more sheets, <strong>upgrade to PRO version</strong> above for complete access.
            </span>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setShowNewForm((prev) => !prev)}
            className={`text-xs font-semibold px-4 py-2.5 rounded-lg transition-all shadow-sm ${
              showNewForm
                ? "bg-slate-100 border border-slate-300 text-slate-700 hover:bg-slate-200"
                : "bg-gradient-to-r from-indigo-600 to-violet-600 text-white hover:from-indigo-500 hover:to-violet-500 shadow-indigo-500/25"
            }`}
          >
            {showNewForm ? "✕ Close Builder" : "+ Add New Sheet"}
          </button>
        )}
      </div>

      {/* Collapsible Builder Panel (Hidden when Free limit is reached) */}
      {showNewForm && !isFreeLimitReached && (
        <div className="bg-white border-2 border-indigo-100 rounded-xl p-6 shadow-md max-w-2xl">
          <NewEndpointForm />
        </div>
      )}

      {/* Active Sheet Switcher & Workspace */}
      <SheetSwitcherWorkspace
        endpoints={endpoints}
        appUrl={appUrl}
        selectedId={activeId}
        onSelect={setSelectedId}
        currentPlan={currentPlan}
      />
    </div>
  );
}

"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import EditEndpointModal from "./EditEndpointModal";
import DeleteButton from "./DeleteButton";
import EndpointWorkspace from "./EndpointWorkspace";
import QrCodeModal from "./QrCodeModal";
import { setPrimaryEndpoint } from "./actions";

interface EndpointItem {
  _id: string;
  name: string;
  googleAppsScriptUrl: string;
  columns: string[];
  dropdownOptions?: Record<string, string[]>;
  isPrimary?: boolean;
}

interface SwitcherProps {
  endpoints: EndpointItem[];
  appUrl: string;
  selectedId: string;
  onSelect: (id: string) => void;
  currentPlan?: string;
}

export default function SheetSwitcherWorkspace({
  endpoints,
  appUrl,
  selectedId,
  onSelect,
  currentPlan = "FREE",
}: SwitcherProps) {
  const router = useRouter();
  const [copiedLink, setCopiedLink] = useState(false);
  const [switchingPrimary, setSwitchingPrimary] = useState(false);

  if (endpoints.length === 0) {
    return (
      <div className="bg-white border-2 border-dashed border-indigo-200/70 text-center py-14 rounded-xl text-sm text-slate-500">
        No sheets connected yet. Click <strong className="text-indigo-600">+ Add New Sheet</strong> above to connect your first Google Sheet.
      </div>
    );
  }

  // Determine the single unlocked sheet when on FREE plan
  const primaryEndpoint =
    endpoints.find((ep) => ep.isPrimary) || endpoints[0];
  const primaryId = primaryEndpoint._id;

  const activeEndpoint =
    endpoints.find((ep) => ep._id === selectedId) || primaryEndpoint;

  const isCurrentLocked =
    currentPlan !== "PRO" && activeEndpoint._id !== primaryId;

  const publicFormUrl = `${appUrl}/f/${activeEndpoint._id}`;

  function handleCopyPublicLink() {
    navigator.clipboard.writeText(publicFormUrl);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  }

  async function handleMakePrimary() {
    setSwitchingPrimary(true);
    const res = await setPrimaryEndpoint(activeEndpoint._id);
    setSwitchingPrimary(false);

    if (res.success) {
      router.refresh();
    } else {
      alert(res.error || "Failed to switch active Free sheet.");
    }
  }

  return (
    <div className="space-y-4">
      {/* Modern Pill Switcher Bar */}
      <div className="flex flex-wrap items-center gap-2 bg-white/90 backdrop-blur p-2 rounded-xl border border-slate-200/80 shadow-sm">
        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 px-2.5">
          Active Sheet:
        </span>
        {endpoints.map((ep) => {
          const isSelected = ep._id === activeEndpoint._id;
          const isLockedTab = currentPlan !== "PRO" && ep._id !== primaryId;

          return (
            <button
              key={ep._id}
              type="button"
              onClick={() => onSelect(ep._id)}
              className={`text-xs font-semibold px-3.5 py-2 rounded-lg transition-all flex items-center gap-2 ${
                isSelected
                  ? isLockedTab
                    ? "bg-amber-600 text-white shadow-sm"
                    : "bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-sm shadow-indigo-500/20"
                  : isLockedTab
                  ? "bg-amber-50/70 text-amber-800 hover:bg-amber-100/80 border border-amber-200/80"
                  : "bg-slate-50 text-slate-600 hover:bg-indigo-50 hover:text-indigo-700 border border-slate-200/80"
              }`}
            >
              {isLockedTab && <span title="Locked on Free Plan">🔒</span>}
              <span>{ep.name}</span>
              <span
                className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono ${
                  isSelected
                    ? "bg-white/20 text-white"
                    : "bg-slate-200/80 text-slate-600"
                }`}
              >
                {ep.columns.length}
              </span>
            </button>
          );
        })}
      </div>

      {/* Elevated Sheet Workspace Card */}
      <div
        key={activeEndpoint._id}
        className={`bg-white border border-slate-200/90 border-t-4 rounded-xl p-5 sm:p-6 shadow-sm ${
          isCurrentLocked ? "border-t-amber-500" : "border-t-indigo-600"
        }`}
      >
        <div className="flex flex-wrap justify-between items-start gap-4 pb-4 border-b border-slate-100">
          <div>
            <div className="flex items-center gap-2.5">
              <h3 className="text-lg font-bold text-slate-900">{activeEndpoint.name}</h3>
              {isCurrentLocked ? (
                <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
                  🔒 Locked on Free Plan
                </span>
              ) : (
                <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                  Active
                </span>
              )}
            </div>
            <p className="text-xs text-slate-400 break-all font-mono mt-1">
              {activeEndpoint.googleAppsScriptUrl}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {!isCurrentLocked && (
              <>
                <button
                  type="button"
                  onClick={handleCopyPublicLink}
                  className="text-xs px-3 py-1.5 rounded-lg border border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 font-semibold transition-colors"
                >
                  {copiedLink ? "✓ Link Copied" : "Copy Public Link"}
                </button>
                <QrCodeModal formName={activeEndpoint.name} publicUrl={publicFormUrl} />
                <a
                  href={publicFormUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs px-3 py-1.5 rounded-lg border border-indigo-200 bg-indigo-50 text-indigo-700 hover:bg-indigo-100 font-semibold transition-colors"
                >
                  Open Form &nearr;
                </a>
                <EditEndpointModal endpoint={activeEndpoint} />
              </>
            )}
            <DeleteButton id={activeEndpoint._id} />
          </div>
        </div>

        {/* Schema Column Pills */}
        <div className="flex items-center gap-1.5 flex-wrap mt-3.5">
          <span className="text-[11px] font-semibold text-slate-400 mr-1">Columns:</span>
          {activeEndpoint.columns.map((col) => (
            <span
              key={col}
              className="bg-indigo-50/70 text-indigo-800 text-xs px-2.5 py-0.5 rounded-md border border-indigo-100 font-mono font-medium"
            >
              {col}
            </span>
          ))}
        </div>

        {/* Locked Sheet Notice vs. Live Workspace */}
        {isCurrentLocked ? (
          <div className="mt-6 bg-amber-50/80 border border-amber-200 rounded-xl p-6 text-center space-y-4">
            <div className="w-10 h-10 rounded-full bg-amber-100 text-amber-700 flex items-center justify-center mx-auto text-lg">
              🔒
            </div>
            <div className="max-w-lg mx-auto space-y-1.5">
              <h4 className="text-base font-bold text-slate-900">
                This Sheet Is Paused on the Free Plan
              </h4>
              <p className="text-xs text-slate-600 leading-relaxed">
                Your data in Google Sheets is completely safe, but Free accounts allow{" "}
                <strong>1 active sheet</strong> at a time. You can either swap this sheet to be your 1 active Free sheet (which will pause <strong>{primaryEndpoint.name}</strong>), or upgrade to PRO to unlock all {endpoints.length} sheets simultaneously.
              </p>
            </div>

            <div className="flex flex-wrap justify-center gap-3 pt-1">
              <button
                type="button"
                disabled={switchingPrimary}
                onClick={handleMakePrimary}
                className="text-xs font-semibold px-4 py-2.5 rounded-lg bg-white border border-slate-300 text-slate-800 hover:bg-slate-100 transition-colors disabled:opacity-50"
              >
                {switchingPrimary
                  ? "Switching Active Sheet..."
                  : "Make This My 1 Active Free Sheet"}
              </button>

              <button
                type="button"
                onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
                className="text-xs font-semibold px-5 py-2.5 rounded-lg bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white shadow-sm"
              >
                ✦ Upgrade to PRO to Unlock All Sheets
              </button>
            </div>
          </div>
        ) : (
          <EndpointWorkspace
            endpointId={activeEndpoint._id}
            formName={activeEndpoint.name}
            scriptUrl={activeEndpoint.googleAppsScriptUrl}
            columns={activeEndpoint.columns}
            dropdownOptions={activeEndpoint.dropdownOptions}
            appUrl={appUrl}
          />
        )}
      </div>
    </div>
  );
}

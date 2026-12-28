"use client";

import React, { useState, useRef, useId } from "react";

interface DynamicLiveFormProps {
  endpointId: string;
  formName: string;
  columns: string[];
  dropdownOptions?: Record<string, string[]>;
  appUrl: string;
  onOptimisticSubmit?: (row: Record<string, any>) => void;
  onSubmitted?: () => void;
}

export default function DynamicLiveForm({
  endpointId,
  formName,
  columns,
  dropdownOptions = {},
  appUrl,
  onOptimisticSubmit,
  onSubmitted,
}: DynamicLiveFormProps) {
  const [formValues, setFormValues] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const rawId = useId();
  const iframeName = `live_iframe_${rawId.replace(/[^a-zA-Z0-9]/g, "")}`;
  const submittedRef = useRef(false);
  const googleFormRef = useRef<HTMLFormElement>(null);
  const textAreaRef = useRef<HTMLTextAreaElement>(null);

  const userInputColumns = columns.filter(
    (col) => col.trim().toLowerCase() !== "date"
  );

  function handleIframeLoad() {
    if (submittedRef.current) {
      submittedRef.current = false;
      setLoading(false);
      setFormValues({});
      setStatus({
        type: "success",
        text: `✦ Entry synced straight to "${formName}" Google Sheet!`,
      });
      onSubmitted?.();
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setStatus(null);

    try {
      const res = await fetch(`${appUrl}/api/v1/submit/${endpointId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
      });
      const config = await res.json();

      if (!res.ok || !config.success) {
        throw new Error(config.error || "Failed to fetch endpoint configuration.");
      }

      const today = new Date().toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
      });

      const payload: Record<string, string> = {};
      columns.forEach((col) => {
        const lower = col.toLowerCase();
        const customChoices = dropdownOptions[col];

        if (lower === "date") {
          payload[col] = today;
        } else if (Array.isArray(customChoices) && customChoices.length > 0) {
          payload[col] = formValues[col] || customChoices[0];
        } else {
          payload[col] = formValues[col] || "";
        }
      });

      if (googleFormRef.current && textAreaRef.current) {
        onOptimisticSubmit?.({
          _rowNumber: `temp_${Date.now()}`,
          _isOptimistic: true,
          ...payload,
        });

        googleFormRef.current.action = config.targetUrl;
        textAreaRef.current.value = JSON.stringify(payload);
        submittedRef.current = true;
        googleFormRef.current.submit();
      }
    } catch (err: any) {
      setLoading(false);
      setStatus({
        type: "error",
        text: `✕ Sync Error: ${err.message}`,
      });
    }
  }

  return (
    <div className="mt-5 bg-gradient-to-br from-indigo-50/60 via-slate-50 to-violet-50/40 border border-indigo-100 rounded-xl p-5 shadow-inner">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-indigo-600" />
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-800">
            Quick Data Entry &mdash; {formName}
          </h4>
        </div>
        <span className="text-[11px] text-indigo-700 bg-white border border-indigo-200/80 px-2.5 py-0.5 rounded-full font-semibold shadow-2xs">
          ✦ Auto-Date Enabled
        </span>
      </div>

      {status && (
        <div
          className={`mb-4 p-3 text-xs font-medium rounded-lg border ${
            status.type === "success"
              ? "bg-emerald-50 border-emerald-200 text-emerald-800"
              : "bg-red-50 border-red-200 text-red-700"
          }`}
        >
          {status.text}
        </div>
      )}

      {/* Hidden iframe + form for CORS-free submission */}
      <iframe name={iframeName} className="hidden" onLoad={handleIframeLoad} />
      <form ref={googleFormRef} method="POST" target={iframeName} className="hidden">
        <textarea ref={textAreaRef} name="text" readOnly />
      </form>

      <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 items-end">
        {userInputColumns.map((col) => {
          const customChoices = dropdownOptions[col];
          const hasDropdown = Array.isArray(customChoices) && customChoices.length > 0;
          const isContact =
            col.toLowerCase().includes("contact") ||
            col.toLowerCase().includes("phone") ||
            col.toLowerCase().includes("mobile");

          return (
            <div key={col}>
              <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wide mb-1.5">
                {col}
              </label>

              {hasDropdown ? (
                <select
                  value={formValues[col] || customChoices[0]}
                  onChange={(e) =>
                    setFormValues((prev) => ({ ...prev, [col]: e.target.value }))
                  }
                  className="w-full text-sm px-3 py-2.5 bg-white border border-slate-200 rounded-lg text-slate-800 shadow-2xs focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 transition-all"
                >
                  {customChoices.map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  type={isContact ? "tel" : "text"}
                  required
                  placeholder={`Enter ${col}`}
                  value={formValues[col] || ""}
                  onChange={(e) =>
                    setFormValues((prev) => ({ ...prev, [col]: e.target.value }))
                  }
                  className="w-full text-sm px-3 py-2.5 bg-white border border-slate-200 rounded-lg text-slate-800 placeholder:text-slate-400 shadow-2xs focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 transition-all"
                />
              )}
            </div>
          );
        })}

        <div className="sm:col-span-2 lg:col-span-3 pt-1">
          <button
            type="submit"
            disabled={loading}
            className="w-full bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white text-xs font-semibold py-3 rounded-lg shadow-sm shadow-indigo-500/25 transition-all disabled:from-slate-400 disabled:to-slate-400 disabled:shadow-none"
          >
            {loading ? "Syncing to Google Sheet..." : "✦ Submit Entry to Sheet"}
          </button>
        </div>
      </form>
    </div>
  );
}

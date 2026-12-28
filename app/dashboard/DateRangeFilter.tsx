"use client";

import React from "react";

export type DatePreset = "ALL" | "TODAY" | "LAST_7" | "THIS_MONTH" | "CUSTOM";

interface DateFilterProps {
  preset: DatePreset;
  onPresetChange: (p: DatePreset) => void;
  startDate: string;
  endDate: string;
  onStartChange: (val: string) => void;
  onEndChange: (val: string) => void;
}

export default function DateRangeFilter({
  preset,
  onPresetChange,
  startDate,
  endDate,
  onStartChange,
  onEndChange,
}: DateFilterProps) {
  const buttons: { id: DatePreset; label: string }[] = [
    { id: "ALL", label: "All Time" },
    { id: "TODAY", label: "Today" },
    { id: "LAST_7", label: "Last 7 Days" },
    { id: "THIS_MONTH", label: "This Month" },
    { id: "CUSTOM", label: "Custom" },
  ];

  return (
    <div className="flex flex-wrap items-center gap-2 mb-3">
      {buttons.map((b) => (
        <button
          key={b.id}
          type="button"
          onClick={() => onPresetChange(b.id)}
          className={`text-[11px] px-2.5 py-1 rounded font-medium border ${
            preset === b.id
              ? "bg-slate-900 text-white border-slate-900"
              : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
          }`}
        >
          {b.label}
        </button>
      ))}

      {preset === "CUSTOM" && (
        <div className="flex items-center gap-1.5 text-xs">
          <input
            type="date"
            value={startDate}
            onChange={(e) => onStartChange(e.target.value)}
            className="px-2 py-1 border border-slate-200 rounded bg-white text-xs"
          />
          <span className="text-slate-400">to</span>
          <input
            type="date"
            value={endDate}
            onChange={(e) => onEndChange(e.target.value)}
            className="px-2 py-1 border border-slate-200 rounded bg-white text-xs"
          />
        </div>
      )}
    </div>
  );
}

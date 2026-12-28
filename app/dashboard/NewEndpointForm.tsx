"use client";

import React, { useState } from "react";
import { createEndpoint } from "./actions";

export default function NewEndpointForm() {
  const [name, setName] = useState("");
  const [scriptUrl, setScriptUrl] = useState("");
  const [columnsInput, setColumnsInput] = useState("Date, Name, Area, Contact, Status");
  const [dropdownConfig, setDropdownConfig] = useState<Record<string, { enabled: boolean; choices: string }>>({
    Status: { enabled: true, choices: "Interested, CAF Collected, Needs Time, Follow Up" },
  });
  const [loading, setLoading] = useState(false);

  const parsedColumns = columnsInput
    .split(",")
    .map((c) => c.trim())
    .filter(Boolean);

  function toggleDropdown(col: string) {
    setDropdownConfig((prev) => ({
      ...prev,
      [col]: {
        enabled: !prev[col]?.enabled,
        choices: prev[col]?.choices || "Option 1, Option 2",
      },
    }));
  }

  function updateChoices(col: string, choices: string) {
    setDropdownConfig((prev) => ({
      ...prev,
      [col]: {
        enabled: true,
        choices,
      },
    }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);

    const dropdownOptions: Record<string, string[]> = {};
    parsedColumns.forEach((col) => {
      const cfg = dropdownConfig[col];
      if (cfg?.enabled) {
        const list = cfg.choices
          .split(",")
          .map((item) => item.trim())
          .filter(Boolean);
        if (list.length > 0) {
          dropdownOptions[col] = list;
        }
      }
    });

    const result = await createEndpoint({
      name,
      googleAppsScriptUrl: scriptUrl,
      columns: parsedColumns,
      dropdownOptions,
    });

    setLoading(false);

    if (result.success) {
      setName("");
      setScriptUrl("");
    } else {
      alert(result.error);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <h2 className="text-base font-bold text-slate-900">Connect New Form</h2>

      <div>
        <label className="block text-xs font-semibold text-slate-600 uppercase mb-1">
          Form Name
        </label>
        <input
          type="text"
          required
          placeholder="FTTH Leads Form"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="w-full text-sm px-3 py-2 border border-slate-200 rounded-md"
        />
      </div>

      <div>
        <label className="block text-xs font-semibold text-slate-600 uppercase mb-1">
          Google Apps Script Web App URL
        </label>
        <input
          type="url"
          required
          placeholder="https://google.com..."
          value={scriptUrl}
          onChange={(e) => setScriptUrl(e.target.value)}
          className="w-full text-sm px-3 py-2 border border-slate-200 rounded-md"
        />
      </div>

      <div>
        <label className="block text-xs font-semibold text-slate-600 uppercase mb-1">
          Sheet Columns (Comma-Separated)
        </label>
        <input
          type="text"
          required
          value={columnsInput}
          onChange={(e) => setColumnsInput(e.target.value)}
          className="w-full text-sm px-3 py-2 border border-slate-200 rounded-md font-mono"
        />
      </div>

      {/* Customizable Dropdown Options Builder */}
      <div className="border-t border-slate-100 pt-3 space-y-2.5">
        <span className="block text-xs font-semibold text-slate-600 uppercase">
          Field Types & Dropdown Options
        </span>

        {parsedColumns
          .filter((col) => col.toLowerCase() !== "date")
          .map((col) => {
            const isDropdown = !!dropdownConfig[col]?.enabled;
            return (
              <div key={col} className="bg-slate-50 p-2.5 rounded border border-slate-200 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-800">{col}</span>
                  <button
                    type="button"
                    onClick={() => toggleDropdown(col)}
                    className={`text-[11px] px-2 py-0.5 rounded font-medium border ${
                      isDropdown
                        ? "bg-slate-900 text-white border-slate-900"
                        : "bg-white text-slate-600 border-slate-300"
                    }`}
                  >
                    {isDropdown ? "Dropdown" : "Text Input"}
                  </button>
                </div>

                {isDropdown && (
                  <input
                    type="text"
                    placeholder="Comma-separated options (e.g., Yes, No, Pending)"
                    value={dropdownConfig[col]?.choices || ""}
                    onChange={(e) => updateChoices(col, e.target.value)}
                    className="w-full text-xs px-2.5 py-1.5 bg-white border border-slate-200 rounded"
                  />
                )}
              </div>
            );
          })}
      </div>

      <button
        type="submit"
        disabled={loading}
        className="w-full bg-slate-900 text-white text-xs font-semibold py-2.5 rounded-md hover:bg-slate-800 disabled:bg-slate-400"
      >
        {loading ? "Saving..." : "Create Live Form"}
      </button>
    </form>
  );
}

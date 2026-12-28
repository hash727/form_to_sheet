"use client";

import React, { useState } from "react";

interface UseCaseConfig {
  id: string;
  label: string;
  badge: string;
  headline: string;
  columns: string[];
  dropdownCol: string;
  options: string[];
  sampleRows: Record<string, string>[];
}

const USE_CASES: UseCaseConfig[] = [
  {
    id: "leads",
    label: "Sales & Leads",
    badge: "CRM & Field Sales",
    headline: "Capture customer inquiries on mobile and track follow-ups by area.",
    columns: ["Date", "Name", "Area", "Contact", "Status"],
    dropdownCol: "Status",
    options: ["Interested", "CAF Collected", "Needs Time", "Follow Up"],
    sampleRows: [
      { Date: "17/12/2026", Name: "Rahul Verma", Area: "Cantonment", Contact: "9876543210", Status: "Interested" },
      { Date: "16/12/2026", Name: "Priya Nair", Area: "Gandhinagar", Contact: "9449912345", Status: "CAF Collected" },
    ],
  },
  {
    id: "service",
    label: "Field Service & ISP",
    badge: "Operations & Repairs",
    headline: "Assign fiber installations or repair tickets and monitor technician progress.",
    columns: ["Date", "Customer", "Locality", "Technician", "Status"],
    dropdownCol: "Status",
    options: ["Assigned", "In Progress", "Resolved", "Parts Needed"],
    sampleRows: [
      { Date: "17/12/2026", Customer: "Apex Clinic", Locality: "Station Road", Technician: "Suresh K.", Status: "Resolved" },
      { Date: "17/12/2026", Customer: "Metro Mart", Locality: "Civil Lines", Technician: "Amit R.", Status: "In Progress" },
    ],
  },
  {
    id: "expenses",
    label: "Expenses & Petty Cash",
    badge: "Finance & Site Logs",
    headline: "Log daily site purchases or payouts and export clean monthly CSVs for accounting.",
    columns: ["Date", "Vendor / Item", "Category", "Amount", "Mode"],
    dropdownCol: "Mode",
    options: ["UPI", "Cash", "Bank Transfer", "Card"],
    sampleRows: [
      { Date: "17/12/2026", "Vendor / Item": "Fiber Patch Cords", Category: "Hardware", Amount: "₹2,450", Mode: "UPI" },
      { Date: "16/12/2026", "Vendor / Item": "Fuel Allowance", Category: "Travel", Amount: "₹600", Mode: "Cash" },
    ],
  },
  {
    id: "tickets",
    label: "Support & Admissions",
    badge: "Helpdesk & Institutes",
    headline: "Manage student batch registrations, fee statuses, or customer support tickets.",
    columns: ["Date", "Applicant", "Batch / Dept", "Phone", "Fee Status"],
    dropdownCol: "Fee Status",
    options: ["Paid", "Partial", "Follow Up", "Scholarship"],
    sampleRows: [
      { Date: "17/12/2026", Applicant: "Ananya Singh", "Batch / Dept": "Full-Stack Morning", Phone: "9123456780", "Fee Status": "Paid" },
      { Date: "16/12/2026", Applicant: "Vikram Das", "Batch / Dept": "Data Analytics", Phone: "9988776655", "Fee Status": "Partial" },
    ],
  },
];

export default function UseCaseShowcase() {
  const [activeTab, setActiveTab] = useState<string>("leads");
  const [customRows, setCustomRows] = useState<Record<string, Record<string, string>[]>>({});
  const [inputs, setInputs] = useState<Record<string, string>>({});

  const current = USE_CASES.find((u) => u.id === activeTab) || USE_CASES[0];
  const rows = customRows[current.id] || current.sampleRows;
  const editableCols = current.columns.filter((c) => c !== "Date");

  function handleAddDemoRow(e: React.FormEvent) {
    e.preventDefault();
    const newEntry: Record<string, string> = { Date: "17/12/2026" };
    editableCols.forEach((col) => {
      if (col === current.dropdownCol) {
        newEntry[col] = inputs[col] || current.options[0];
      } else {
        newEntry[col] = inputs[col] || "Sample Entry";
      }
    });

    setCustomRows((prev) => ({
      ...prev,
      [current.id]: [newEntry, ...rows],
    }));
    setInputs({});
  }

  return (
    <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
      {/* Use-Case Selector Tabs */}
      <div className="flex flex-wrap border-b border-slate-200 bg-slate-50 p-2 gap-2">
        {USE_CASES.map((uc) => {
          const isSelected = uc.id === current.id;
          return (
            <button
              key={uc.id}
              type="button"
              onClick={() => {
                setActiveTab(uc.id);
                setInputs({});
              }}
              className={`text-xs font-semibold px-4 py-2 rounded-lg transition-all ${
                isSelected
                  ? "bg-slate-900 text-white shadow-sm"
                  : "text-slate-600 hover:bg-slate-200/70 hover:text-slate-900"
              }`}
            >
              {uc.label}
            </button>
          );
        })}
      </div>

      <div className="p-6 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded">
              {current.badge}
            </span>
            <h3 className="text-base font-bold text-slate-900 mt-1.5">{current.headline}</h3>
          </div>
          <div className="text-xs text-slate-500 font-mono bg-slate-50 px-2.5 py-1 rounded border border-slate-200">
            Row 1: {current.columns.join(" | ")}
          </div>
        </div>

        {/* Interactive Form Simulator */}
        <form
          onSubmit={handleAddDemoRow}
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 bg-slate-50 p-4 rounded-lg border border-slate-200 items-end"
        >
          {editableCols.map((col) => (
            <div key={col}>
              <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                {col}
              </label>
              {col === current.dropdownCol ? (
                <select
                  value={inputs[col] || current.options[0]}
                  onChange={(e) => setInputs((p) => ({ ...p, [col]: e.target.value }))}
                  className="w-full text-xs px-2.5 py-2 bg-white border border-slate-300 rounded-md"
                >
                  {current.options.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  type="text"
                  required
                  placeholder={`Enter ${col}`}
                  value={inputs[col] || ""}
                  onChange={(e) => setInputs((p) => ({ ...p, [col]: e.target.value }))}
                  className="w-full text-xs px-2.5 py-2 bg-white border border-slate-300 rounded-md"
                />
              )}
            </div>
          ))}

          <button
            type="submit"
            className="w-full bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold py-2 px-3 rounded-md transition-colors"
          >
            + Test Sync Row
          </button>
        </form>

        {/* Live Simulated Google Sheet Table */}
        <div className="overflow-x-auto border border-slate-200 rounded-lg">
          <table className="w-full text-left border-collapse text-xs">
            <thead className="bg-slate-100 text-slate-700 uppercase">
              <tr>
                {current.columns.map((col) => (
                  <th key={col} className="py-2 px-3 border-b border-slate-200 font-semibold">
                    {col}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {rows.map((r, i) => (
                <tr key={i} className={i === 0 && customRows[current.id] ? "bg-emerald-50/60" : ""}>
                  {current.columns.map((col) => (
                    <td key={col} className="py-2 px-3 whitespace-nowrap">
                      {col === current.dropdownCol ? (
                        <span className="px-2 py-0.5 rounded bg-slate-100 font-semibold text-slate-800">
                          {r[col]}
                        </span>
                      ) : (
                        r[col]
                      )}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

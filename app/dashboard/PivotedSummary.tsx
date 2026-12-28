"use client";

import React, { useMemo } from "react";

interface PivotedSummaryProps {
  rows: Record<string, any>[];
  columns: string[];
  dropdownOptions?: Record<string, string[]>;
}

export default function PivotedSummary({
  rows,
  columns,
  dropdownOptions = {},
}: PivotedSummaryProps) {
  const pivotData = useMemo(() => {
    const nonDateCols = columns.filter((c) => c.trim().toLowerCase() !== "date");

    // Prefer 'Area' for rows, otherwise pick the first non-dropdown text column
    const rowGroupCol =
      nonDateCols.find((c) => c.trim().toLowerCase() === "area") ||
      nonDateCols.find((c) => !dropdownOptions[c]?.length) ||
      nonDateCols[0];

    // Prefer 'Status' for columns, otherwise pick the first configured dropdown column
    const colGroupCol =
      nonDateCols.find((c) => c.trim().toLowerCase() === "status" && c !== rowGroupCol) ||
      nonDateCols.find((c) => (dropdownOptions[c]?.length || 0) > 0 && c !== rowGroupCol);

    if (!rowGroupCol || !colGroupCol || rows.length === 0) return null;

    const statusSet = new Set<string>(dropdownOptions[colGroupCol] || []);
    rows.forEach((r) => {
      const val = String(r[colGroupCol] ?? "").trim();
      if (val) statusSet.add(val);
    });
    const statuses = Array.from(statusSet);

    const matrix: Record<string, Record<string, number>> = {};
    const columnTotals: Record<string, number> = {};
    statuses.forEach((s) => (columnTotals[s] = 0));

    rows.forEach((r) => {
      const groupVal = String(r[rowGroupCol] ?? "Unspecified").trim() || "Unspecified";
      const statusVal = String(r[colGroupCol] ?? "").trim();

      if (!matrix[groupVal]) {
        matrix[groupVal] = {};
        statuses.forEach((s) => (matrix[groupVal][s] = 0));
      }

      if (statusVal && matrix[groupVal][statusVal] !== undefined) {
        matrix[groupVal][statusVal] += 1;
        columnTotals[statusVal] += 1;
      }
    });

    const groups = Object.keys(matrix).sort((a, b) => a.localeCompare(b));

    return {
      rowGroupCol,
      colGroupCol,
      groups,
      statuses,
      matrix,
      columnTotals,
      grandTotal: rows.length,
    };
  }, [rows, columns, dropdownOptions]);

  if (!pivotData) return null;

  const { rowGroupCol, colGroupCol, groups, statuses, matrix, columnTotals, grandTotal } =
    pivotData;

  return (
    <div className="mb-5 bg-gradient-to-r from-slate-900 via-slate-900 to-indigo-950 rounded-xl p-4 sm:p-5 text-white shadow-md">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3.5">
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-indigo-400" />
          <h5 className="text-xs font-bold uppercase tracking-wider text-slate-100">
            {rowGroupCol} &times; {colGroupCol} Analytics
          </h5>
        </div>
        <span className="text-[11px] font-bold text-indigo-200 bg-indigo-500/20 px-3 py-1 rounded-full border border-indigo-400/30">
          Total Records: {grandTotal}
        </span>
      </div>

      <div className="overflow-x-auto rounded-lg border border-slate-800 bg-white text-slate-900">
        <table className="w-full text-left border-collapse text-xs">
          <thead className="bg-slate-100 text-slate-700 uppercase">
            <tr>
              <th className="py-2.5 px-3.5 border-b border-slate-200 font-bold">
                {rowGroupCol}
              </th>
              {statuses.map((status) => (
                <th
                  key={status}
                  className="py-2.5 px-3.5 border-b border-slate-200 font-bold text-center"
                >
                  {status}
                </th>
              ))}
              <th className="py-2.5 px-3.5 border-b border-slate-200 font-extrabold text-right bg-indigo-50/80 text-indigo-950">
                Total
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-slate-700">
            {groups.map((group) => {
              const rowTotal = statuses.reduce((sum, s) => sum + (matrix[group][s] || 0), 0);
              return (
                <tr key={group} className="hover:bg-indigo-50/40 transition-colors">
                  <td className="py-2.5 px-3.5 font-semibold text-slate-900 whitespace-nowrap">
                    {group}
                  </td>
                  {statuses.map((status) => {
                    const count = matrix[group][status] || 0;
                    return (
                      <td key={status} className="py-2.5 px-3.5 text-center">
                        <span
                          className={`inline-block min-w-[1.75rem] px-2 py-0.5 rounded-full font-mono text-[11px] ${
                            count > 0
                              ? "bg-indigo-50 text-indigo-700 border border-indigo-200/80 font-bold"
                              : "text-slate-300"
                          }`}
                        >
                          {count}
                        </span>
                      </td>
                    );
                  })}
                  <td className="py-2.5 px-3.5 text-right font-extrabold font-mono bg-indigo-50/40 text-indigo-900">
                    {rowTotal}
                  </td>
                </tr>
              );
            })}
          </tbody>
          <tfoot className="bg-slate-900 font-bold text-white">
            <tr>
              <td className="py-2.5 px-3.5">Grand Total</td>
              {statuses.map((status) => (
                <td key={status} className="py-2.5 px-3.5 text-center font-mono text-indigo-200">
                  {columnTotals[status] || 0}
                </td>
              ))}
              <td className="py-2.5 px-3.5 text-right font-mono text-emerald-300 bg-indigo-950">
                {grandTotal}
              </td>
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  );
}

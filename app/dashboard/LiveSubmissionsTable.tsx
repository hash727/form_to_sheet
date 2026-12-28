"use client";

import React, { useState, useEffect, useCallback, useRef, useId, useMemo } from "react";
import PivotedSummary from "./PivotedSummary";
import DateRangeFilter, { DatePreset } from "./DateRangeFilter";

interface TableProps {
  scriptUrl: string;
  columns: string[];
  dropdownOptions?: Record<string, string[]>;
  refreshKey?: number;
  optimisticRow?: Record<string, any> | null;
  onSyncComplete?: () => void;
}

function parseSheetDate(raw: any): Date | null {
  if (!raw) return null;
  const str = String(raw).trim();
  const dmy = str.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})/);
  if (dmy) {
    return new Date(Number(dmy[3]), Number(dmy[2]) - 1, Number(dmy[1]));
  }
  const parsed = new Date(str);
  if (!isNaN(parsed.getTime())) {
    return new Date(parsed.getFullYear(), parsed.getMonth(), parsed.getDate());
  }
  return null;
}

export default function LiveSubmissionsTable({
  scriptUrl,
  columns,
  dropdownOptions = {},
  refreshKey = 0,
  optimisticRow,
  onSyncComplete,
}: TableProps) {
  const [rows, setRows] = useState<Record<string, any>[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [preset, setPreset] = useState<DatePreset>("ALL");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  const [editingRowNum, setEditingRowNum] = useState<number | null>(null);
  const [editValues, setEditValues] = useState<Record<string, string>>({});
  const [busyRow, setBusyRow] = useState<number | null>(null);

  const rawId = useId();
  const iframeName = `table_iframe_${rawId.replace(/[^a-zA-Z0-9]/g, "")}`;
  const formRef = useRef<HTMLFormElement>(null);
  const textAreaRef = useRef<HTMLTextAreaElement>(null);
  const pendingMutation = useRef(false);

  const fetchRows = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/sheets/rows", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ scriptUrl }),
      });
      const data = await res.json();
      if (data.success) {
        setRows(data.rows || []);
        onSyncComplete?.();
      } else {
        setError(data.error || "Failed to load sheet rows.");
      }
    } catch (err: any) {
      setError(err.message || "Failed to connect to server proxy.");
    } finally {
      setLoading(false);
    }
  }, [scriptUrl]);


  useEffect(() => {
    fetchRows();
  },[fetchRows, refreshKey]);

  function submitMutation(payload: Record<string, any>) {
    if (!formRef.current || !textAreaRef.current) return;
    formRef.current.action = scriptUrl;
    textAreaRef.current.value = JSON.stringify(payload);
    pendingMutation.current = true;
    formRef.current.submit();
  }

  function handleIframeLoad() {
    if (pendingMutation.current) {
      pendingMutation.current = false;
      setBusyRow(null);
      setEditingRowNum(null);
      fetchRows();
    }
  }

  function startEdit(row: Record<string, any>) {
    setEditingRowNum(row._rowNumber);
    const initial: Record<string, string> = {};
    columns.forEach((col) => {
      initial[col] = String(row[col] ?? "");
    });
    setEditValues(initial);
  }

  function handleSaveEdit(rowNumber: number) {
    setBusyRow(rowNumber);
    submitMutation({
      _action: "update",
      _rowNumber: rowNumber,
      ...editValues,
    });
  }

  function handleDelete(rowNumber: number) {
    if (!confirm("Delete this row permanently from your Google Sheet?")) return;
    setBusyRow(rowNumber);
    submitMutation({
      _action: "delete",
      _rowNumber: rowNumber,
    });
  }

  // Combine optimisticRow with confirmed rows before date/search filtering;
  const displayRows = useMemo(() => {
    if(!optimisticRow) return rows;
    return [optimisticRow, ...rows];
  }, [rows, optimisticRow]);

  // 1. Filter rows by Date Range first (feeds both PivotedSummary & Table)
  const dateFilteredRows = useMemo(() => {
    if (preset === "ALL") return displayRows;

    const dateCol = columns.find((c) => c.trim().toLowerCase() === "date");
    if (!dateCol) return rows;

    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());

    return rows.filter((row) => {
      const rowDate = parseSheetDate(row[dateCol]);
      if (!rowDate) return false;

      if (preset === "TODAY") {
        return rowDate.getTime() === todayStart.getTime();
      }
      if (preset === "LAST_7") {
        const sevenDaysAgo = new Date(todayStart);
        sevenDaysAgo.setDate(todayStart.getDate() - 6);
        return rowDate >= sevenDaysAgo && rowDate <= todayStart;
      }
      if (preset === "THIS_MONTH") {
        return (
          rowDate.getFullYear() === todayStart.getFullYear() &&
          rowDate.getMonth() === todayStart.getMonth()
        );
      }
      if (preset === "CUSTOM") {
        if (startDate) {
          const [sy, sm, sd] = startDate.split("-").map(Number);
          if (rowDate < new Date(sy, sm - 1, sd)) return false;
        }
        if (endDate) {
          const [ey, em, ed] = endDate.split("-").map(Number);
          if (rowDate > new Date(ey, em - 1, ed)) return false;
        }
        return true;
      }
      return true;
    });
  }, [displayRows, columns, preset, startDate, endDate]);

  // 2. Apply text search on top of date-filtered rows for the table
  const filteredRows = dateFilteredRows.filter((row) =>
    columns.some((col) =>
      String(row[col] ?? "")
        .toLowerCase()
        .includes(search.toLowerCase())
    )
  );

  function handleExportCSV() {
    if (filteredRows.length === 0) {
      alert("No records available to export.");
      return;
    }

    const escapeCell = (val: any) => {
      const str = String(val ?? "");
      if (str.includes(",") || str.includes('"') || str.includes("\n")) {
        return `"${str.replace(/"/g, '""')}"`;
      }
      return str;
    };

    const headerLine = columns.map(escapeCell).join(",");
    const dataLines = filteredRows.map((row) =>
      columns.map((col) => escapeCell(row[col])).join(",")
    );

    // Prepend UTF-8 BOM (\uFEFF) so Excel opens special characters cleanly
    const csvContent = "\uFEFF" + [headerLine, ...dataLines].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);

    const todayStr = new Date().toLocaleDateString("en-CA"); // YYYY-MM-DD
    const link = document.createElement("a");
    link.href = url;
    link.download = `sheet-records-${todayStr}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="mt-4 bg-white border border-slate-200 rounded-lg p-4">
      <iframe name={iframeName} className="hidden" onLoad={handleIframeLoad} />
      <form ref={formRef} method="POST" target={iframeName} className="hidden">
        <textarea ref={textAreaRef} name="text" readOnly />
      </form>

      <DateRangeFilter
        preset={preset}
        onPresetChange={setPreset}
        startDate={startDate}
        endDate={endDate}
        onStartChange={setStartDate}
        onEndChange={setEndDate}
      />

      <PivotedSummary
        rows={dateFilteredRows}
        columns={columns}
        dropdownOptions={dropdownOptions}
      />

      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700">
          Sheet Records ({filteredRows.length})
        </h4>
        <div className="flex items-center gap-2">
          <input
            type="text"
            placeholder="Search records..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="text-xs px-2.5 py-1.5 border border-slate-200 rounded-md focus:outline-none focus:ring-1 focus:ring-slate-900"
          />
          <button
            type="button"
            onClick={handleExportCSV}
            disabled={filteredRows.length === 0}
            title="Select 'All Time' in the date filter above to export all records before clicking Export"
            className="text-xs px-2.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-md font-medium disabled:bg-slate-300"
          >
            Export CSV
          </button>

          <button
            type="button"
            onClick={fetchRows}
            disabled={loading}
            className="text-xs px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-md font-medium"
          >
            {loading ? "Refreshing..." : "Refresh"}
          </button>
        </div>
      </div>

      {error ? (
        <p className="text-xs text-red-600 bg-red-50 p-2.5 rounded border border-red-200">
          {error}
        </p>
      ) : filteredRows.length === 0 ? (
        <p className="text-xs text-slate-400 text-center py-6">
          {loading ? "Loading sheet data..." : "No matching records found."}
        </p>
      ) : (
        <div className="overflow-x-auto max-h-72 border border-slate-100 rounded-md">
          <table className="w-full text-left border-collapse text-xs">
            <thead className="bg-slate-50 text-slate-600 uppercase sticky top-0">
              <tr>
                {columns.map((col) => (
                  <th key={col} className="py-2 px-3 border-b border-slate-200 font-semibold">
                    {col}
                  </th>
                ))}
                <th className="py-2 px-3 border-b border-slate-200 font-semibold text-right">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {filteredRows.map((row) => {
                const isEditing = editingRowNum === row._rowNumber;
                const isBusy = busyRow === row._rowNumber;

                return (
                  <tr 
                    key={row._rowNumber} 
                    className={row._isOptimistic ? "bg-amber-50/70 animate-pulse" : "hover:bg-slate-50"}
                  >
                    {columns.map((col) => {
                      const choices = dropdownOptions[col];
                      const hasDropdown = Array.isArray(choices) && choices.length > 0;

                      return (
                        <td key={col} className="py-2 px-3 whitespace-nowrap">
                          {isEditing && col.toLowerCase() !== "date" ? (
                            hasDropdown ? (
                              <select
                                value={editValues[col] || choices[0]}
                                onChange={(e) =>
                                  setEditValues((p) => ({ ...p, [col]: e.target.value }))
                                }
                                className="text-xs px-2 py-1 border border-slate-300 rounded bg-white"
                              >
                                {choices.map((opt) => (
                                  <option key={opt} value={opt}>
                                    {opt}
                                  </option>
                                ))}
                              </select>
                            ) : (
                              <input
                                type="text"
                                value={editValues[col] || ""}
                                onChange={(e) =>
                                  setEditValues((p) => ({ ...p, [col]: e.target.value }))
                                }
                                className="text-xs px-2 py-1 border border-slate-300 rounded bg-white w-28"
                              />
                            )
                          ) : (
                            String(row[col] ?? "")
                          )}
                        </td>
                      );
                    })}

                    <td className="py-2 px-3 whitespace-nowrap text-right space-x-2">
                      {row._isOptimistic ? (
                          <span className="text-[11px] font-medium text-amber-700">Syncing...</span>
                      ) : isEditing ? (
                            <>
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => handleSaveEdit(row._rowNumber)}
                                className="text-emerald-700 hover:underline font-semibold"
                              >
                                {isBusy ? "Saving..." : "Save"}
                              </button>
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => setEditingRowNum(null)}
                                className="text-slate-500 hover:underline"
                              >
                                Cancel
                              </button>
                            </>
                          ) : (
                            <>
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => startEdit(row)}
                                className="text-slate-700 hover:underline font-medium"
                              >
                                Edit
                              </button>
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => handleDelete(row._rowNumber)}
                                className="text-red-600 hover:underline font-medium"
                              >
                                {isBusy ? "..." : "Delete"}
                              </button>
                            </>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

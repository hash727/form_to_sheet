"use client";

import React, { useState, useEffect } from "react";

interface EndpointOption {
  _id: string;
  name: string;
  columns: string[];
}

export default function GoogleSheetOnboarding({
  endpoints = [],
  selectedId,
  onSelect,
}: {
  endpoints?: EndpointOption[];
  selectedId: string;
  onSelect: (id: string) => void;
}) {
  const [isOpen, setIsOpen] = useState<boolean>(endpoints.length === 0);
  const [currentSlide, setCurrentSlide] = useState<number>(0);
  const [autoPlay, setAutoPlay] = useState<boolean>(false);
  const [copiedScript, setCopiedScript] = useState(false);
  const [copiedHeaders, setCopiedHeaders] = useState(false);

  const selectedEndpoint = endpoints.find((ep) => ep._id === selectedId);
  const activeColumns =
    selectedEndpoint?.columns && selectedEndpoint.columns.length > 0
      ? selectedEndpoint.columns
      : ["Date", "Name", "Area", "Contact", "Status"];

  const scriptLines = [
    "function doGet(e) {",
    "  try {",
    "    var sheet = SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();",
    "    var lastRow = sheet.getLastRow();",
    "    var lastCol = sheet.getLastColumn();",
    "    var rows = [];",
    "    if (lastRow > 1 && lastCol > 0) {",
    "      var data = sheet.getRange(1, 1, lastRow, lastCol).getValues();",
    "      var headers = data[0];",
    "      for (var i = 1; i < data.length; i++) {",
    "        var rowObj = { _rowNumber: i + 1 };",
    "        for (var j = 0; j < headers.length; j++) {",
    "          var cellVal = data[i][j];",
    "          if (cellVal instanceof Date) {",
    "            cellVal = Utilities.formatDate(cellVal, Session.getScriptTimeZone(), 'dd/MM/yyyy');",
    "          }",
    "          rowObj[headers[j]] = cellVal;",
    "        }",
    "        rows.push(rowObj);",
    "      }",
    "      rows.reverse();",
    "    }",
    "    var jsonOutput = JSON.stringify({ success: true, rows: rows });",
    "    var callback = e && e.parameter && e.parameter.callback;",
    "    if (callback) {",
    "      return ContentService.createTextOutput(callback + '(' + jsonOutput + ')').setMimeType(ContentService.MimeType.JAVASCRIPT);",
    "    }",
    "    return ContentService.createTextOutput(jsonOutput).setMimeType(ContentService.MimeType.JSON);",
    "  } catch (err) {",
    "    var errJson = JSON.stringify({ success: false, error: err.toString() });",
    "    var cb = e && e.parameter && e.parameter.callback;",
    "    if (cb) {",
    "      return ContentService.createTextOutput(cb + '(' + errJson + ')').setMimeType(ContentService.MimeType.JAVASCRIPT);",
    "    }",
    "    return ContentService.createTextOutput(errJson).setMimeType(ContentService.MimeType.JSON);",
    "  }",
    "}",
    "",
    "function doPost(e) {",
    "  try {",
    "    var raw = (e.parameter && e.parameter.text) ? e.parameter.text : e.postData.contents;",
    "    var payload = JSON.parse(raw);",
    "    var sheet = SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();",
    "    var headers = sheet.getRange(1, 1, 1, Math.max(1, sheet.getLastColumn())).getValues()[0];",
    "    if (payload._action === 'delete' && payload._rowNumber) {",
    "      sheet.deleteRow(Number(payload._rowNumber));",
    "      return ContentService.createTextOutput(JSON.stringify({ success: true, action: 'deleted' })).setMimeType(ContentService.MimeType.JSON);",
    "    }",
    "    if (payload._action === 'update' && payload._rowNumber) {",
    "      var rowNum = Number(payload._rowNumber);",
    "      var updatedRow = headers.map(function(h) { return payload[h] !== undefined ? payload[h] : ''; });",
    "      sheet.getRange(rowNum, 1, 1, headers.length).setValues([updatedRow]);",
    "      return ContentService.createTextOutput(JSON.stringify({ success: true, action: 'updated' })).setMimeType(ContentService.MimeType.JSON);",
    "    }",
    "    if (!headers || !headers[0]) {",
    "      headers = Object.keys(payload);",
    "      sheet.getRange(1, 1, 1, headers.length).setValues([headers]);",
    "    }",
    "    var newRow = headers.map(function(h) { return payload[h] !== undefined ? payload[h] : ''; });",
    "    sheet.appendRow(newRow);",
    "    return ContentService.createTextOutput(JSON.stringify({ success: true, action: 'appended' })).setMimeType(ContentService.MimeType.JSON);",
    "  } catch (err) {",
    "    return ContentService.createTextOutput(JSON.stringify({ success: false, error: err.toString() })).setMimeType(ContentService.MimeType.JSON);",
    "  }",
    "}",
  ];

  const scriptText = scriptLines.join("\n");

  const slides = [
    {
      step: "Step 1 of 4",
      title: "Create Sheet & Paste Row 1 Headers",
      caption:
        "Open a blank Google Sheet, click cell A1, and press Ctrl+V after copying the tab-separated headers below.",
      visual: (
        <div className="bg-white rounded-lg border border-slate-200 overflow-hidden shadow-xs">
          <div className="bg-emerald-700 text-white px-3 py-1.5 text-[11px] font-semibold flex items-center justify-between">
            <span>Untitled spreadsheet — Google Sheets</span>
            <span className="font-mono text-emerald-100">Cell A1 selected</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs border-collapse font-mono">
              <thead>
                <tr className="bg-slate-100 text-slate-500 text-[10px]">
                  <th className="w-8 border border-slate-200 py-1 text-center"></th>
                  {activeColumns.map((_, i) => (
                    <th key={i} className="border border-slate-200 py-1 px-3 text-center">
                      {String.fromCharCode(65 + (i % 26))}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td className="bg-slate-100 text-slate-500 text-[10px] border border-slate-200 text-center font-bold">
                    1
                  </td>
                  {activeColumns.map((col, idx) => (
                    <td
                      key={`${col}_${idx}`}
                      className={`border px-3 py-2 font-bold text-slate-900 whitespace-nowrap ${
                        idx === 0
                          ? "border-2 border-indigo-600 bg-indigo-50/50"
                          : "border-slate-200 bg-white"
                      }`}
                    >
                      {col}
                    </td>
                  ))}
                </tr>
                <tr className="text-slate-300">
                  <td className="bg-slate-100 text-slate-400 text-[10px] border border-slate-200 text-center">
                    2
                  </td>
                  {activeColumns.map((_, i) => (
                    <td key={i} className="border border-slate-200 px-3 py-2 text-[11px]">
                      Auto-filled on submit
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      ),
    },
    {
      step: "Step 2 of 4",
      title: "Open Apps Script & Paste Code.gs",
      caption:
        "In Google Sheets, click Extensions → Apps Script, delete any default code inside Code.gs, paste the script, and click Save (Ctrl+S).",
      visual: (
        <div className="bg-slate-950 text-slate-200 rounded-lg border border-slate-800 overflow-hidden text-xs">
          <div className="bg-slate-900 border-b border-slate-800 px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-[11px]">
            <div className="flex items-center gap-2">
              <span className="text-slate-400">Extensions</span>
              <span className="text-slate-600">&rarr;</span>
              <span className="px-2 py-0.5 rounded bg-indigo-500/20 text-indigo-300 border border-indigo-400/30 font-semibold">
                Apps Script (Code.gs)
              </span>
            </div>
            <span className="text-emerald-400 font-mono text-[10px]">● Saved</span>
          </div>
          <pre className="p-3.5 text-[11px] font-mono text-indigo-200 overflow-x-auto leading-relaxed">
            {`function doGet(e) {\n  // Reads sheet rows & formats Date as dd/MM/yyyy\n}\n\nfunction doPost(e) {\n  // Handles append, update & delete automatically\n}`}
          </pre>
        </div>
      ),
    },
    {
      step: "Step 3 of 4",
      title: "Deploy as a Public Web App",
      caption:
        "Click Deploy → New deployment, choose Web app as the type, set Execute as to Me, and Who has access to Anyone.",
      visual: (
        <div className="bg-white rounded-lg border border-slate-200 p-4 space-y-2.5 text-xs shadow-xs max-w-md mx-auto">
          <div className="flex items-center justify-between border-b border-slate-100 pb-2">
            <span className="font-bold text-slate-900">New deployment</span>
            <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 border border-indigo-200">
              Web app
            </span>
          </div>
          <div className="flex items-center justify-between bg-slate-50 px-3 py-2 rounded border border-slate-200">
            <span className="text-slate-500">Execute as</span>
            <span className="font-bold text-slate-900">Me (your email)</span>
          </div>
          <div className="flex items-center justify-between bg-emerald-50 px-3 py-2 rounded border border-emerald-300">
            <span className="text-emerald-800 font-medium">Who has access</span>
            <span className="font-bold text-emerald-900">Anyone ✓</span>
          </div>
          <div className="text-right pt-1">
            <span className="inline-block bg-indigo-600 text-white text-[11px] font-semibold px-3.5 py-1 rounded">
              Deploy
            </span>
          </div>
        </div>
      ),
    },
    {
      step: "Step 4 of 4",
      title: "Authorize & Paste the /exec URL",
      caption:
        "Approve Google's permission prompt, copy the generated Web App URL ending in /exec, and paste it into + Add New Sheet.",
      visual: (
        <div className="bg-white rounded-lg border border-slate-200 p-4 space-y-2.5 text-xs shadow-xs">
          <p className="font-bold text-slate-800">Deployment successfully updated</p>
          <div className="bg-slate-50 border border-indigo-200 rounded-md p-2.5 font-mono text-[11px] text-slate-700 break-all">
            https://google.com
            <span className="bg-emerald-100 text-emerald-800 font-bold px-1 rounded">exec</span>
          </div>
          <p className="text-[11px] text-slate-500">
            Make sure the copied link ends with <strong>/exec</strong> (not <code>/dev</code>).
          </p>
        </div>
      ),
    },
  ];

  useEffect(() => {
    if (!isOpen || !autoPlay) return;
    const timer = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % slides.length);
    }, 4500);
    return () => clearInterval(timer);
  }, [isOpen, autoPlay, slides.length]);

  function handleCopyScript() {
    navigator.clipboard.writeText(scriptText);
    setCopiedScript(true);
    setTimeout(() => setCopiedScript(false), 2000);
  }

  function handleCopyHeaders() {
    navigator.clipboard.writeText(activeColumns.join("\t"));
    setCopiedHeaders(true);
    setTimeout(() => setCopiedHeaders(false), 2000);
  }

  function handleDownload() {
    const blob = new Blob([scriptText], { type: "text/plain;charset=utf-8" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = "Code.gs";
    link.click();
    URL.revokeObjectURL(link.href);
  }

  const activeSlide = slides[currentSlide];

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-bold text-slate-900">Google Sheet Setup Guide</h3>
          <p className="text-xs text-slate-500">
            Interactive 4-step demo slideshow, Row 1 headers, and <code>Code.gs</code> download.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setIsOpen((prev) => !prev)}
          className="text-xs font-semibold px-3.5 py-1.5 rounded-lg border border-slate-300 bg-slate-50 hover:bg-slate-100 text-slate-700"
        >
          {isOpen ? "Hide Setup Guide" : "Show Setup Demo"}
        </button>
      </div>

      {isOpen && (
        <div className="mt-4 pt-4 border-t border-slate-100 space-y-4">
          {/* Top Action Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              {endpoints.length > 0 ? (
                <select
                  value={selectedId}
                  onChange={(e) => onSelect(e.target.value)}
                  aria-label="Select sheet for setup preview"
                  className="text-xs px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-800 font-medium focus:outline-none focus:ring-1 focus:ring-indigo-600"
                >
                  {endpoints.map((ep) => (
                    <option key={ep._id} value={ep._id}>
                      Preview: {ep.name}
                    </option>
                  ))}
                  <option value="default">Default Template</option>
                </select>
              ) : (
                <span className="text-xs text-slate-500">Default Template Preview</span>
              )}

              <button
                type="button"
                onClick={handleCopyHeaders}
                className="text-xs px-3 py-1.5 rounded-lg border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-semibold"
              >
                {copiedHeaders ? "✓ Copied for A1" : "Copy Row 1 Headers"}
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setAutoPlay((prev) => !prev)}
                className="text-xs px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 font-medium"
              >
                {autoPlay ? "Pause Demo" : "Auto-Play"}
              </button>
              <button
                type="button"
                onClick={handleCopyScript}
                className="text-xs px-3 py-1.5 rounded-lg border border-slate-300 bg-slate-50 hover:bg-slate-100 font-medium"
              >
                {copiedScript ? "✓ Script Copied" : "Copy Script"}
              </button>
              <button
                type="button"
                onClick={handleDownload}
                className="text-xs px-3 py-1.5 rounded-lg bg-gradient-to-r from-indigo-600 to-violet-600 text-white hover:from-indigo-500 hover:to-violet-500 font-semibold"
              >
                Download Code.gs
              </button>
            </div>
          </div>

          {/* Active Slide Card */}
          <div className="bg-gradient-to-br from-slate-50 via-indigo-50/40 to-slate-50 border border-indigo-100 rounded-xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[11px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-indigo-600 text-white">
                {activeSlide.step}
              </span>
              <div className="flex items-center gap-1.5">
                {slides.map((s, idx) => (
                  <button
                    key={s.step}
                    type="button"
                    aria-label={`Go to ${s.step}`}
                    onClick={() => {
                      setAutoPlay(false);
                      setCurrentSlide(idx);
                    }}
                    className={`h-2 rounded-full transition-all ${
                      idx === currentSlide ? "w-6 bg-indigo-600" : "w-2 bg-slate-300 hover:bg-slate-400"
                    }`}
                  />
                ))}
              </div>
            </div>

            <div>
              <h4 className="text-base font-bold text-slate-900">{activeSlide.title}</h4>
              <p className="text-xs text-slate-600 mt-1">{activeSlide.caption}</p>
            </div>

            {activeSlide.visual}

            {/* Previous / Next Controls */}
            <div className="flex items-center justify-between pt-2 border-t border-slate-200/70">
              <button
                type="button"
                onClick={() => {
                  setAutoPlay(false);
                  setCurrentSlide((prev) => (prev - 1 + slides.length) % slides.length);
                }}
                className="text-xs font-semibold px-3.5 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-slate-700"
              >
                &larr; Previous
              </button>

              <span className="text-[11px] font-mono text-slate-500">
                {currentSlide + 1} / {slides.length}
              </span>

              <button
                type="button"
                onClick={() => {
                  setAutoPlay(false);
                  setCurrentSlide((prev) => (prev + 1) % slides.length);
                }}
                className="text-xs font-semibold px-3.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white"
              >
                Next &rarr;
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

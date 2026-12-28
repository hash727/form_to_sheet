"use client";

import React, { useState } from "react";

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
  // Open by default for first-time users; collapsed for returning users with sheets
  const [isOpen, setIsOpen] = useState<boolean>(endpoints.length === 0);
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

  return (
    <div className="bg-white border border-slate-200 rounded-lg p-4 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-bold text-slate-900">Google Sheet Setup Guide</h3>
          <p className="text-xs text-slate-500">
            Row 1 headers, Apps Script (<code>Code.gs</code>), and deployment steps.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setIsOpen((prev) => !prev)}
          className="text-xs font-semibold px-3 py-1.5 rounded-md border border-slate-300 bg-slate-50 hover:bg-slate-100 text-slate-700"
        >
          {isOpen ? "Hide Setup Guide" : "Show Setup Guide"}
        </button>
      </div>

      {isOpen && (
        <div className="mt-4 pt-4 border-t border-slate-100 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            {endpoints.length > 0 ? (
              <select
                value={selectedId}
                onChange={(e) => onSelect(e.target.value)}
                aria-label="Select sheet for setup preview"
                className="text-xs px-2.5 py-1.5 rounded border border-slate-300 bg-white text-slate-800 font-medium focus:outline-none focus:ring-1 focus:ring-slate-900"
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

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleCopyScript}
                className="text-xs px-3 py-1.5 rounded border border-slate-300 bg-slate-50 hover:bg-slate-100 font-medium"
              >
                {copiedScript ? "Script Copied!" : "Copy Script"}
              </button>

              <button
                type="button"
                onClick={handleDownload}
                className="text-xs px-3 py-1.5 rounded bg-slate-900 text-white hover:bg-slate-800 font-medium"
              >
                Download Code.gs
              </button>
            </div>
          </div>

          <div className="bg-slate-50 border border-slate-200 rounded-md p-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-bold uppercase text-slate-500 mr-1">
                Row 1 Headers:
              </span>
              {activeColumns.map((col, idx) => (
                <span
                  key={`${col}_${idx}`}
                  className="text-xs font-mono bg-white border border-slate-200 text-slate-800 px-2 py-0.5 rounded"
                >
                  {col}
                </span>
              ))}
            </div>

            <button
              type="button"
              onClick={handleCopyHeaders}
              title="Copies tab-separated headers—select cell A1 in Google Sheets and press Ctrl+V"
              className="text-[11px] px-2.5 py-1 rounded border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 font-semibold"
            >
              {copiedHeaders ? "Copied for A1!" : "Copy Row 1 Headers"}
            </button>
          </div>

          <ol className="list-decimal list-inside space-y-1.5 text-xs text-slate-700 bg-slate-50 p-3.5 rounded border border-slate-100">
            <li>
              Create a Google Sheet, select cell <strong>A1</strong>, and paste your Row 1 headers:{" "}
              <span className="font-mono font-semibold text-slate-900">
                {activeColumns.join(", ")}
              </span>
              .
            </li>
            <li>
              Open <strong>Extensions &rarr; Apps Script</strong> and replace the editor code with
              the downloaded <strong>Code.gs</strong> script.
            </li>
            <li>
              Click <strong>Deploy &rarr; New deployment</strong>, select <strong>Web app</strong>,
              set Execute as <strong>Me</strong>, and Who has access to <strong>Anyone</strong>.
            </li>
            <li>
              Authorize permissions, copy the generated <strong>Web App URL</strong> (ending in{" "}
              <code>/exec</code>), and paste it into the form builder below.
            </li>
          </ol>
        </div>
      )}
    </div>
  );
}

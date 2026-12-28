"use client";

import React, { useState } from "react";
import { updateEndpoint } from "./actions";

interface EditProps {
  endpoint: {
    _id: string;
    name: string;
    googleAppsScriptUrl: string;
    columns: string[];
    dropdownOptions?: Record<string, string[]>;
  };
}

export default function EditEndpointModal({ endpoint }: EditProps) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState(endpoint.name);
  const [scriptUrl, setScriptUrl] = useState(endpoint.googleAppsScriptUrl);
  const [colsStr, setColsStr] = useState(endpoint.columns.join(", "));
  const [saving, setSaving] = useState(false);

  const initialDropdowns: Record<string, { on: boolean; list: string }> = {};
  Object.entries(endpoint.dropdownOptions || {}).forEach(([k, v]) => {
    initialDropdowns[k] = { on: true, list: v.join(", ") };
  });
  const [ddMap, setDdMap] = useState(initialDropdowns);

  const cols = colsStr.split(",").map((c) => c.trim()).filter(Boolean);

  async function onSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);

    const dropdownOptions: Record<string, string[]> = {};
    cols.forEach((c) => {
      if (ddMap[c]?.on && ddMap[c]?.list) {
        dropdownOptions[c] = ddMap[c].list.split(",").map((s) => s.trim()).filter(Boolean);
      }
    });

    const res = await updateEndpoint(endpoint._id, {
      name,
      googleAppsScriptUrl: scriptUrl,
      columns: cols,
      dropdownOptions,
    });

    setSaving(false);
    if (res.success) setOpen(false);
    else alert(res.error);
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="text-xs text-slate-600 hover:text-slate-900 font-medium"
      >
        Edit
      </button>

      {open && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <form onSubmit={onSave} className="bg-white rounded-lg max-w-md w-full p-5 space-y-3 shadow-lg">
            <h3 className="text-sm font-bold text-slate-900">Edit Endpoint</h3>

            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full text-sm px-3 py-2 border border-slate-200 rounded"
            />

            <input
              type="url"
              required
              value={scriptUrl}
              onChange={(e) => setScriptUrl(e.target.value)}
              className="w-full text-sm px-3 py-2 border border-slate-200 rounded"
            />

            <input
              type="text"
              required
              value={colsStr}
              onChange={(e) => setColsStr(e.target.value)}
              className="w-full text-sm px-3 py-2 border border-slate-200 rounded font-mono"
            />

            <div className="max-h-44 overflow-y-auto space-y-2 border-t pt-2">
              {cols.filter((c) => c.toLowerCase() !== "date").map((c) => (
                <div key={c} className="bg-slate-50 p-2 rounded border border-slate-200 space-y-1.5">
                  <div className="flex justify-between items-center">
                    <span className="text-xs font-medium">{c}</span>
                    <button
                      type="button"
                      onClick={() =>
                        setDdMap((p) => ({
                          ...p,
                          [c]: { on: !p[c]?.on, list: p[c]?.list || "Option 1, Option 2" },
                        }))
                      }
                      className="text-[11px] px-2 py-0.5 border rounded bg-white"
                    >
                      {ddMap[c]?.on ? "Dropdown" : "Text"}
                    </button>
                  </div>
                  {ddMap[c]?.on && (
                    <input
                      type="text"
                      value={ddMap[c]?.list || ""}
                      onChange={(e) =>
                        setDdMap((p) => ({ ...p, [c]: { on: true, list: e.target.value } }))
                      }
                      className="w-full text-xs px-2 py-1 border rounded bg-white"
                    />
                  )}
                </div>
              ))}
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="text-xs px-3 py-1.5 border rounded text-slate-600"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="text-xs px-3 py-1.5 rounded bg-slate-900 text-white"
              >
                {saving ? "Saving..." : "Save Changes"}
              </button>
            </div>
          </form>
        </div>
      )}
    </>
  );
}

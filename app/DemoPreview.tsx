"use client";
import { useState } from "react";

export default function DemoPreview() {
  const [rows, setRows] = useState([{ name: "John Doe", area: "Cantonment", status: "Interested" }]);
  const [name, setName] = useState("");
  return (
    <div className="border rounded-lg p-4 bg-white">
      <form onSubmit={(e) => { e.preventDefault(); if (name) setRows([{ name, area: "Main Road", status: "Interested" }, ...rows]); setName(""); }} className="flex gap-2 mb-3">
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Lead name" className="border px-2 py-1 text-sm flex-1 rounded" />
        <button className="bg-slate-900 text-white px-3 py-1 text-xs rounded">Add Row</button>
      </form>
      <div className="text-xs space-y-1">{rows.map((r, i) => <div key={i} className="border-b py-1">{r.name} — {r.area} ({r.status})</div>)}</div>
    </div>
  );
}

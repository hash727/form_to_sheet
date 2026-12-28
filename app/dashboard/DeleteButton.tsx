"use client";

import React, { useState } from "react";
import { deleteEndpoint } from "./actions";

export default function DeleteButton({ id }: { id: string }) {
  const [isConfirming, setIsConfirming] = useState(false);
  const [loading, setLoading] = useState(false);

  async function handleDelete() {
    setLoading(true);
    const result = await deleteEndpoint(id);
    setLoading(false);
    
    if (!result.success) {
      alert(result.error);
      setIsConfirming(false);
    }
  }

  if (isConfirming) {
    return (
      <div className="flex items-center gap-2">
        <span className="text-xs text-red-500 font-medium">Are you sure?</span>
        <button
          onClick={handleDelete}
          disabled={loading}
          className="text-xs bg-red-600 hover:bg-red-700 text-white font-medium px-2 py-1 rounded transition-colors"
        >
          {loading ? "Dropping..." : "Yes, Delete"}
        </button>
        <button
          onClick={() => setIsConfirming(false)}
          disabled={loading}
          className="text-xs bg-slate-100 hover:bg-slate-200 text-slate-600 font-medium px-2 py-1 rounded transition-colors"
        >
          Cancel
        </button>
      </div>
    );
  }

  return (
    <button
      onClick={() => setIsConfirming(true)}
      className="text-xs text-slate-400 hover:text-red-600 font-medium transition-colors"
    >
      Delete Endpoint
    </button>
  );
}

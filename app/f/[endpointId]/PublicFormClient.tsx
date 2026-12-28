"use client";

import React, { useState, useRef, useId } from "react";

interface PublicFormProps {
  endpointId: string;
  formName: string;
  columns: string[];
  dropdownOptions: Record<string, string[]>;
}

export default function PublicFormClient({
  endpointId,
  formName,
  columns,
  dropdownOptions,
}: PublicFormProps) {
  const [formValues, setFormValues] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const rawId = useId();
  const iframeName = `pub_iframe_${rawId.replace(/[^a-zA-Z0-9]/g, "")}`;
  const formRef = useRef<HTMLFormElement>(null);
  const textAreaRef = useRef<HTMLTextAreaElement>(null);
  const inFlight = useRef(false);

  const inputColumns = columns.filter((col) => col.trim().toLowerCase() !== "date");

  function handleIframeLoad() {
    if (inFlight.current) {
      inFlight.current = false;
      setLoading(false);
      setFormValues({});
      setSubmitted(true);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const res = await fetch(`/api/v1/submit/${endpointId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
      });
      const config = await res.json();

      if (!res.ok || !config.success) {
        throw new Error(config.error || "Unable to connect to form endpoint.");
      }

      const today = new Date().toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
      });

      const payload: Record<string, string> = {};
      columns.forEach((col) => {
        const choices = dropdownOptions[col];
        if (col.trim().toLowerCase() === "date") {
          payload[col] = today;
        } else if (Array.isArray(choices) && choices.length > 0) {
          payload[col] = formValues[col] || choices[0];
        } else {
          payload[col] = formValues[col] || "";
        }
      });

      if (formRef.current && textAreaRef.current) {
        formRef.current.action = config.targetUrl;
        textAreaRef.current.value = JSON.stringify(payload);
        inFlight.current = true;
        formRef.current.submit();
      }
    } catch (err: any) {
      setLoading(false);
      setError(err.message || "Submission failed. Please try again.");
    }
  }

  if (submitted) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-8 text-center shadow-sm space-y-4">
        <div className="w-10 h-10 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto font-bold">
          &#10003;
        </div>
        <h2 className="text-lg font-bold text-slate-900">Entry Submitted!</h2>
        <p className="text-xs text-slate-500">
          Your response for <strong>{formName}</strong> has been recorded.
        </p>
        <button
          type="button"
          onClick={() => setSubmitted(false)}
          className="text-xs font-semibold bg-slate-900 text-white px-5 py-2.5 rounded-md hover:bg-slate-800"
        >
          Submit Another Response
        </button>
      </div>
    );
  }

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 shadow-sm">
      <iframe name={iframeName} className="hidden" onLoad={handleIframeLoad} />
      <form ref={formRef} method="POST" target={iframeName} className="hidden">
        <textarea ref={textAreaRef} name="text" readOnly />
      </form>

      <div className="border-b border-slate-100 pb-4 mb-5">
        <h1 className="text-xl font-bold tracking-tight text-slate-900">{formName}</h1>
        <p className="text-xs text-slate-500 mt-1">
          Fill in the details below and submit to update the sheet.
        </p>
      </div>

      {error && (
        <div className="mb-4 p-3 text-xs bg-red-50 border border-red-200 text-red-700 rounded-md">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        {inputColumns.map((col) => {
          const choices = dropdownOptions[col];
          const hasDropdown = Array.isArray(choices) && choices.length > 0;
          const isContact =
            col.toLowerCase().includes("contact") ||
            col.toLowerCase().includes("phone") ||
            col.toLowerCase().includes("mobile");

          return (
            <div key={col}>
              <label className="block text-xs font-semibold uppercase text-slate-600 mb-1.5">
                {col}
              </label>

              {hasDropdown ? (
                <select
                  value={formValues[col] || choices[0]}
                  onChange={(e) =>
                    setFormValues((prev) => ({ ...prev, [col]: e.target.value }))
                  }
                  className="w-full text-sm px-3 py-2.5 bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-1 focus:ring-slate-900"
                >
                  {choices.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  type={isContact ? "tel" : "text"}
                  required
                  placeholder={`Enter ${col}`}
                  value={formValues[col] || ""}
                  onChange={(e) =>
                    setFormValues((prev) => ({ ...prev, [col]: e.target.value }))
                  }
                  className="w-full text-sm px-3 py-2.5 bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-1 focus:ring-slate-900"
                />
              )}
            </div>
          );
        })}

        <button
          type="submit"
          disabled={loading}
          className="w-full bg-slate-900 text-white text-xs font-semibold py-3 rounded-md hover:bg-slate-800 transition-colors disabled:bg-slate-400 mt-2"
        >
          {loading ? "Submitting..." : "Submit Entry"}
        </button>
      </form>
    </div>
  );
}

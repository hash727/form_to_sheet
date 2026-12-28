"use client";

import React, { useState } from "react";
import GoogleSheetOnboarding from "./dashboard/GoogleSheetOnBoarding";

export default function PublicOnboardingDemo() {
  const [selectedId, setSelectedId] = useState<string>("default");

  return (
    <div
      className="rounded-2xl bg-gradient-to-br from-emerald-950 via-teal-950 to-slate-950 p-4 sm:p-6 border border-emerald-500/30 shadow-xl
        [&_.bg-indigo-600]:!bg-emerald-600
        [&_.bg-indigo-50]:!bg-emerald-50
        [&_.hover\:bg-indigo-100:hover]:!bg-emerald-100
        [&_.text-indigo-700]:!text-emerald-800
        [&_.border-indigo-200]:!border-emerald-300
        [&_.border-indigo-100]:!border-emerald-200/80
        [&_.border-indigo-600]:!border-emerald-600
        [&_.from-indigo-600]:!from-emerald-600
        [&_.to-violet-600]:!to-teal-600
        [&_.hover\:from-indigo-500:hover]:!from-emerald-500
        [&_.hover\:to-violet-500:hover]:!to-teal-500
        [&_.via-indigo-50\/40]:!via-emerald-50/60"
    >
      <GoogleSheetOnboarding
        endpoints={[]}
        selectedId={selectedId}
        onSelect={setSelectedId}
      />
    </div>
  );
}

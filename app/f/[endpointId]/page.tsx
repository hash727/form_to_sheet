import React, { Suspense } from "react";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import mongoose from "mongoose";
import { dbConnect } from "@/lib/db";
import { FormEndpoint } from "@/models/FormEndpoints";
import PublicFormClient from "./PublicFormClient";

async function PublicFormLoader({
  params,
}: {
  params: Promise<{ endpointId: string }>;
}) {
  await connection();
  const { endpointId } = await params;

  if (!mongoose.Types.ObjectId.isValid(endpointId)) {
    notFound();
  }

  await dbConnect();
  const endpoint: any = await FormEndpoint.findById(endpointId)
    .select("userId name columns dropdownOptions isPrimary createdAt") // Exclude googleAppsScriptUrl from client payload
    .lean();

  if (!endpoint) {
    notFound();
  }

   // Check if owner is on FREE plan and whether this is their 1 active primary sheet
   const db = mongoose.connection.db;
   const owner = mongoose.Types.ObjectId.isValid(endpoint.userId)
     ? await db?.collection("users").findOne({ _id: new mongoose.Types.ObjectId(endpoint.userId) })
     : null;
 
   const ownerPlan = owner?.plan || "FREE";
 
   if (ownerPlan !== "PRO") {
     const userSheets = await FormEndpoint.find({ userId: endpoint.userId })
       .sort({ createdAt: 1 })
       .select("_id isPrimary")
       .lean();
 
     const activeSheet: any =
       userSheets.find((s: any) => s.isPrimary) || userSheets[0];
 
     const isAllowedOnFree =
       activeSheet && activeSheet._id.toString() === endpoint._id.toString();
 
     if (!isAllowedOnFree) {
       return (
         <div className="bg-white border border-amber-200 rounded-xl p-8 text-center shadow-sm space-y-3">
           <div className="w-10 h-10 rounded-full bg-amber-100 text-amber-700 flex items-center justify-center mx-auto text-lg">
             ⏸
           </div>
           <h1 className="text-lg font-bold text-slate-900">Form Currently Paused</h1>
           <p className="text-xs text-slate-500 leading-relaxed">
             <strong>{endpoint.name}</strong> is temporarily paused. Please contact the workspace administrator to re-enable submissions.
           </p>
         </div>
       );
     }
   }
   
  const serialized = {
    endpointId: String(endpoint._id),
    formName: String(endpoint.name || ""),
    columns: Array.isArray(endpoint.columns) ? (endpoint.columns as string[]) : [],
    dropdownOptions: endpoint.dropdownOptions
      ? (Object.fromEntries(Object.entries(endpoint.dropdownOptions)) as Record<string, string[]>)
      : ({} as Record<string, string[]>),
  };

  return <PublicFormClient {...serialized} />;
}

export default function PublicFormPage({
  params,
}: {
  params: Promise<{ endpointId: string }>;
}) {
  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-between p-4 sm:p-8 font-sans text-slate-900">
      <div className="max-w-lg w-full mx-auto my-auto">
        <Suspense
          fallback={
            <div className="bg-white border border-slate-200 rounded-xl p-8 text-center text-xs text-slate-500 shadow-sm">
              Loading form...
            </div>
          }
        >
          <PublicFormLoader params={params} />
        </Suspense>
      </div>

      <footer className="text-center text-[11px] text-slate-400 pt-6">
        Powered by <span className="font-semibold text-slate-600">FormToSheet</span>
      </footer>
    </div>
  );
}

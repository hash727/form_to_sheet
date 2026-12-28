"use client";

import React, { useState } from "react";
import DynamicLiveForm from "./DynamicLiveForm";
import LiveSubmissionsTable from "./LiveSubmissionsTable";

interface EndpointWorkspaceProps {
  endpointId: string;
  formName: string;
  scriptUrl: string;
  columns: string[];
  dropdownOptions?: Record<string, string[]>;
  appUrl: string;
}

export default function EndpointWorkspace({
  endpointId,
  formName,
  scriptUrl,
  columns,
  dropdownOptions = {},
  appUrl,
}: EndpointWorkspaceProps) {
  const [refreshKey, setRefreshKey] = useState(0);
  const [optimisticRow, setOptimisticRow] = useState<Record<string, any> | null>(null);

  return (
    <>
      <DynamicLiveForm
        endpointId={endpointId}
        formName={formName}
        columns={columns}
        dropdownOptions={dropdownOptions}
        appUrl={appUrl}
        onOptimisticSubmit={(row: any) => setOptimisticRow(row)}
        onSubmitted={() => setRefreshKey((prev) => prev + 1)}
      />

      <LiveSubmissionsTable
        scriptUrl={scriptUrl}
        columns={columns}
        dropdownOptions={dropdownOptions}
        refreshKey={refreshKey}
        optimisticRow={optimisticRow}
        onSyncComplete={() => setOptimisticRow(null)}
      />
    </>
  );
}

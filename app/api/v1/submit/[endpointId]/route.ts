
import axios from "axios";
import { NextRequest, NextResponse } from "next/server";
import { dbConnect } from "@/lib/db";
import { FormEndpoint } from "@/models/FormEndpoints";

// 1. Define standard reusable CORS headers mapping
const corsHeaders = {
  "Access-Control-Allow-Origin": "*", // 👈 Permits any external webpage form to submit data safely
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
};

// 2. Add an OPTIONS function to automatically reply to browser security preflight checks
export async function OPTIONS() {
  return new NextResponse(null, {
    status: 204,
    headers: corsHeaders,
  });
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ endpointId: string }> }
) {
  try {
    await dbConnect();
    const { endpointId } = await params;
    
    // 1. Fetch form route setup from MongoDB
    const config = await FormEndpoint.findById(endpointId);
    if (!config) {
      return NextResponse.json({ error: "Endpoint configuration not found" }, { status: 404, headers: corsHeaders });
    }

    // 2. Instantly return the configuration details back to the client browser
    return NextResponse.json(
      { 
        success: true, 
        targetUrl: config.googleAppsScriptUrl,
        columns: config.columns
      }, 
      { status: 200, headers: corsHeaders }
    );
  } catch (error: any) {
    return NextResponse.json({ error: error.message || "Internal Server Error" }, { status: 500, headers: corsHeaders });
  }
}
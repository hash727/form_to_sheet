import { NextRequest, NextResponse } from "next/server";
import { connection } from "next/server";

export async function POST(req: NextRequest) {
  try {
    await connection();
    const { scriptUrl } = await req.json();

    if (!scriptUrl || !scriptUrl.startsWith("https://script.google.com")) {
      return NextResponse.json(
        { success: false, error: "Invalid Google Apps Script URL." },
        { status: 400 }
      );
    }

    const res = await fetch(scriptUrl, {
      method: "GET",
      redirect: "follow",
      cache: "no-store",
    });

    const text = await res.text();

    // If Google returns HTML (login page or error page), surface a clear message
    if (text.trim().startsWith("<!DOCTYPE") || text.trim().startsWith("<html")) {
      return NextResponse.json(
        {
          success: false,
          error:
            "Google returned an HTML login/error page. Make sure your Apps Script deployment has 'Who has access' set to 'Anyone' (not 'Anyone with a Google account') and uses the /exec URL.",
        },
        { status: 403 }
      );
    }

    const data = JSON.parse(text);
    return NextResponse.json(data, { status: 200 });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || "Failed to fetch sheet rows." },
      { status: 500 }
    );
  }
}

import { NextRequest, NextResponse } from "next/server";
import { handleGmailCallback, syncGmailMessages } from "@/lib/gmail";

export async function GET(req: NextRequest) {
  const code = req.nextUrl.searchParams.get("code");
  if (!code) {
    return NextResponse.redirect(new URL("/?gmail=error", req.url));
  }

  try {
    await handleGmailCallback(code);
    await syncGmailMessages(10).catch((e) => console.error("Initial Gmail sync failed:", e));
    return NextResponse.redirect(new URL("/?gmail=connected", req.url));
  } catch (error) {
    console.error("[GET /api/gmail/callback]", error);
    return NextResponse.redirect(new URL("/?gmail=error", req.url));
  }
}

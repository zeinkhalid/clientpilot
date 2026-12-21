import { NextResponse } from "next/server";
import { getGmailAuthUrl, isGmailConfigured } from "@/lib/gmail";

export async function GET() {
  if (!isGmailConfigured()) {
    return NextResponse.json(
      {
        error:
          "Google OAuth is not configured yet. Add GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET in .env to enable live Gmail sync.",
      },
      { status: 400 }
    );
  }

  const url = getGmailAuthUrl();
  return NextResponse.redirect(url);
}

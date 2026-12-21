import { NextResponse } from "next/server";
import { syncGmailMessages } from "@/lib/gmail";

export async function POST() {
  try {
    const result = await syncGmailMessages(12);
    return NextResponse.json(result);
  } catch (error) {
    console.error("[POST /api/gmail/sync]", error);
    return NextResponse.json({ error: "Failed to sync Gmail messages" }, { status: 500 });
  }
}

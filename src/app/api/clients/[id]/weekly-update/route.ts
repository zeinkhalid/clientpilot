import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { generateClientReply } from "@/lib/ai";
import { createGmailDraft } from "@/lib/gmail";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = await req.json().catch(() => ({}));
    const pushToGmail = Boolean(body.pushToGmail);

    const client = await prisma.client.findUnique({
      where: { id },
      include: { tasks: true },
    });

    if (!client) {
      return NextResponse.json({ error: "Client not found" }, { status: 404 });
    }

    const done = client.tasks.filter((t) => t.status === "done").map((t) => `• [Done] ${t.title}`);
    const active = client.tasks
      .filter((t) => t.status === "in_progress" || t.status === "todo")
      .map((t) => `• [Active] ${t.title}`);
    const waiting = client.tasks
      .filter((t) => t.status === "waiting_client")
      .map((t) => `• [Waiting on your feedback] ${t.title}`);

    const summaryLines = [
      done.length ? `Completed:\n${done.join("\n")}` : "",
      active.length ? `In Progress / Next Up:\n${active.join("\n")}` : "",
      waiting.length ? `Needs Your Input:\n${waiting.join("\n")}` : "",
    ]
      .filter(Boolean)
      .join("\n\n");

    const { draft, usedLiveAI } = await generateClientReply({
      clientName: client.name,
      company: client.company,
      brandTone: client.brandTone,
      emailSubject: `Weekly Progress Update — ${client.company}`,
      emailBody: summaryLines || "All weekly deliverables are on track.",
      clientSow: client.sowSummary,
      intent: "weekly_update",
      extraContext: summaryLines,
    });

    let gmailResult: { pushedToGmail: boolean; draftId: string | null } | null = null;
    if (pushToGmail) {
      gmailResult = await createGmailDraft({
        to: client.email,
        subject: `Weekly Progress Update — ${client.company}`,
        body: draft,
      });
    }

    return NextResponse.json({
      draft,
      usedLiveAI,
      pushedToGmail: gmailResult?.pushedToGmail ?? false,
      draftId: gmailResult?.draftId ?? null,
    });
  } catch (error) {
    console.error("[POST /api/clients/[id]/weekly-update]", error);
    return NextResponse.json({ error: "Failed to generate weekly update" }, { status: 500 });
  }
}

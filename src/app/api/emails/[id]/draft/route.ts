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
    const body = await req.json();
    const {
      intent = "standard",
      customDraft,
      pushToGmail = false,
      markRead = false,
    } = body as {
      intent?: "standard" | "scope_pushback" | "payment_chase" | "weekly_update";
      customDraft?: string;
      pushToGmail?: boolean;
      markRead?: boolean;
    };

    const email = await prisma.emailMessage.findUnique({
      where: { id },
      include: { client: true },
    });

    if (!email) {
      return NextResponse.json({ error: "Email not found" }, { status: 404 });
    }

    let draftText = customDraft;
    let usedLiveAI = false;

    if (!draftText) {
      const result = await generateClientReply({
        clientName: email.client.name,
        company: email.client.company,
        brandTone: email.client.brandTone,
        emailSubject: email.subject,
        emailBody: email.body,
        clientSow: email.client.sowSummary,
        intent,
        extraContext: email.suggestedQuoteAmount
          ? `Suggested add-on quote: $${email.suggestedQuoteAmount}`
          : undefined,
      });
      draftText = result.draft;
      usedLiveAI = result.usedLiveAI;
    }

    let gmailResult: { pushedToGmail: boolean; draftId: string | null } | null = null;
    if (pushToGmail) {
      gmailResult = await createGmailDraft({
        to: email.senderEmail,
        subject: email.subject,
        body: draftText,
        threadId: email.threadId,
      });
    }

    const updated = await prisma.emailMessage.update({
      where: { id },
      data: {
        suggestedReply: draftText,
        gmailDraftId: gmailResult?.draftId ?? email.gmailDraftId,
        isRead: markRead ? true : email.isRead,
      },
    });

    return NextResponse.json({
      email: updated,
      draft: draftText,
      usedLiveAI,
      pushedToGmail: gmailResult?.pushedToGmail ?? false,
      draftId: gmailResult?.draftId ?? null,
    });
  } catch (error) {
    console.error("[POST /api/emails/[id]/draft]", error);
    return NextResponse.json({ error: "Failed to process draft" }, { status: 500 });
  }
}

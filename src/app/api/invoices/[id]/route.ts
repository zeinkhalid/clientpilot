import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { generateClientReply } from "@/lib/ai";
import { createGmailDraft } from "@/lib/gmail";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = await req.json();
    const { action, status, pushToGmail = false } = body as {
      action?: "chase" | "update_status";
      status?: string;
      pushToGmail?: boolean;
    };

    const invoice = await prisma.invoice.findUnique({
      where: { id },
      include: { client: true },
    });

    if (!invoice) {
      return NextResponse.json({ error: "Invoice not found" }, { status: 404 });
    }

    if (action === "chase") {
      const daysOverdue = Math.max(
        1,
        Math.floor((Date.now() - new Date(invoice.dueDate).getTime()) / (1000 * 60 * 60 * 24))
      );

      const { draft, usedLiveAI } = await generateClientReply({
        clientName: invoice.client.name,
        company: invoice.client.company,
        brandTone: invoice.client.brandTone,
        emailSubject: `Invoice #${invoice.invoiceNumber} — Payment Follow-up`,
        emailBody: `${invoice.description} ($${invoice.amount} ${invoice.currency})`,
        clientSow: invoice.client.sowSummary,
        intent: "payment_chase",
        extraContext: `Invoice #${invoice.invoiceNumber} for $${invoice.amount} (${daysOverdue} days past due)`,
      });

      let gmailResult: { pushedToGmail: boolean; draftId: string | null } | null = null;
      if (pushToGmail) {
        gmailResult = await createGmailDraft({
          to: invoice.client.email,
          subject: `Follow-up: Invoice #${invoice.invoiceNumber} (${invoice.client.company})`,
          body: draft,
        });
      }

      const updated = await prisma.invoice.update({
        where: { id },
        data: { lastChasedAt: new Date() },
      });

      return NextResponse.json({
        invoice: updated,
        draft,
        usedLiveAI,
        pushedToGmail: gmailResult?.pushedToGmail ?? false,
      });
    }

    const updated = await prisma.invoice.update({
      where: { id },
      data: {
        status: status ?? invoice.status,
        paidAt: status === "paid" ? new Date() : invoice.paidAt,
      },
    });

    return NextResponse.json({ invoice: updated });
  } catch (error) {
    console.error("[PATCH /api/invoices/[id]]", error);
    return NextResponse.json({ error: "Failed to update invoice" }, { status: 500 });
  }
}

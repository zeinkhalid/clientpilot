import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { generateClientReply } from "@/lib/ai";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = await req.json().catch(() => ({}));
    const targetRate = Number(body.targetRate) || 0;

    const client = await prisma.client.findUnique({
      where: { id },
      include: { tasks: true },
    });

    if (!client) {
      return NextResponse.json({ error: "Client not found" }, { status: 404 });
    }

    const proposedRate = targetRate > 0 ? targetRate : Math.round(client.hourlyRate * 1.2);
    const completedCount = client.tasks.filter((t) => t.status === "done").length;

    const { draft, usedLiveAI } = await generateClientReply({
      clientName: client.name,
      company: client.company,
      brandTone: client.brandTone,
      emailSubject: `Upcoming Q1 Rate Adjustment — ${client.company}`,
      emailBody: `Propose adjusting rate from $${client.hourlyRate}/hr to $${proposedRate}/hr starting next billing cycle, giving 30 days notice and highlighting consistent value delivered.`,
      clientSow: client.sowSummary,
      intent: "standard",
      extraContext: `Current rate: $${client.hourlyRate}/hr. Proposed new rate: $${proposedRate}/hr (30-day advance notice). Completed deliverables tracked: ${completedCount}. Write a warm, confident, non-apologetic rate-increase notice.`,
    });

    const fallbackNotice = `Hi ${client.name.split(" ")[0]},\n\nIt has been a pleasure partnering with the ${client.company} team and shipping our recent milestones together.\n\nStarting next billing cycle (with 30 days' notice), I'll be updating my standard rate from $${client.hourlyRate}/hr to $${proposedRate}/hr to reflect the expanded scope and dedicated turnaround time we've built together.\n\nAll current in-flight deliverables remain locked at our existing rate. Let me know if you'd like to jump on a quick 10-minute call to align on Q1 priorities!\n\nBest,\nAlex`;

    return NextResponse.json({
      draft: usedLiveAI ? draft : fallbackNotice,
      proposedRate,
      usedLiveAI,
    });
  } catch (error) {
    console.error("[POST /api/clients/[id]/rate-increase]", error);
    return NextResponse.json({ error: "Failed to draft rate increase email" }, { status: 500 });
  }
}

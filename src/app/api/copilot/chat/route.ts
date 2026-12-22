import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { askInboxCopilot } from "@/lib/ai";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { question, history = [] } = body as {
      question: string;
      history?: Array<{ role: "user" | "assistant"; content: string }>;
    };

    if (!question?.trim()) {
      return NextResponse.json({ error: "Question is required" }, { status: 400 });
    }

    const [clients, emails, tasks, invoices] = await Promise.all([
      prisma.client.findMany({
        include: { _count: { select: { contracts: true } } },
      }),
      prisma.emailMessage.findMany({
        orderBy: { receivedAt: "desc" },
        take: 25,
        include: { client: { select: { company: true } } },
      }),
      prisma.task.findMany({
        orderBy: { dueDate: "asc" },
        include: { client: { select: { company: true } } },
      }),
      prisma.invoice.findMany({
        orderBy: { dueDate: "asc" },
        include: { client: { select: { company: true } } },
      }),
    ]);

    const snapshot = {
      clients: clients.map((c) => ({
        name: c.name,
        company: c.company,
        email: c.email,
        hourlyRate: c.hourlyRate,
        retainerMonthly: c.retainerMonthly,
        healthScore: c.healthScore,
        sentiment: c.sentiment,
        sowSummary: c.sowSummary,
        contractsCount: c._count.contracts,
      })),
      emails: emails.map((e) => ({
        company: e.client.company,
        senderName: e.senderName,
        subject: e.subject,
        aiSummary: e.aiSummary,
        aiPriority: e.aiPriority,
        aiSentiment: e.aiSentiment,
        isScopeCreep: e.isScopeCreep,
        suggestedQuoteAmount: e.suggestedQuoteAmount,
        isWaitingOnClient: e.isWaitingOnClient,
        isRead: e.isRead,
      })),
      tasks: tasks.map((t) => ({
        company: t.client.company,
        title: t.title,
        status: t.status,
        priority: t.priority,
        dueDate: t.dueDate ? t.dueDate.toISOString() : null,
        estimatedHours: t.estimatedHours,
        isOutOfScope: t.isOutOfScope,
      })),
      invoices: invoices.map((i) => ({
        company: i.client.company,
        invoiceNumber: i.invoiceNumber,
        amount: i.amount,
        status: i.status,
        dueDate: i.dueDate.toISOString(),
      })),
    };

    const result = await askInboxCopilot({
      question: question.trim(),
      history,
      snapshot,
    });

    return NextResponse.json(result);
  } catch (error) {
    console.error("[POST /api/copilot/chat]", error);
    return NextResponse.json({ error: "Copilot failed to respond" }, { status: 500 });
  }
}

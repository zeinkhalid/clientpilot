import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { isGeminiConfigured } from "@/lib/ai";
import { isGmailConfigured } from "@/lib/gmail";
import { seedDemoData } from "@/lib/seed-data";

export async function GET() {
  try {
    // Auto-seed on first boot if empty
    const clientCount = await prisma.client.count();
    if (clientCount === 0) {
      await seedDemoData(false);
    }

    const [clients, emails, tasks, invoices, gmailAccount] = await Promise.all([
      prisma.client.findMany({
        orderBy: [{ healthScore: "asc" }, { name: "asc" }],
        include: {
          contracts: {
            orderBy: { createdAt: "desc" },
          },
          _count: {
            select: { emails: true, tasks: true, invoices: true, contracts: true },
          },
        },
      }),
      prisma.emailMessage.findMany({
        orderBy: { receivedAt: "desc" },
        include: {
          client: {
            select: {
              id: true,
              name: true,
              company: true,
              email: true,
              avatarColor: true,
              hourlyRate: true,
              sowSummary: true,
              brandTone: true,
              healthScore: true,
            },
          },
          tasks: true,
        },
      }),
      prisma.task.findMany({
        orderBy: [{ dueDate: "asc" }, { createdAt: "desc" }],
        include: {
          client: {
            select: { id: true, name: true, company: true, avatarColor: true },
          },
        },
      }),
      prisma.invoice.findMany({
        orderBy: { dueDate: "asc" },
        include: {
          client: {
            select: { id: true, name: true, company: true, email: true, avatarColor: true },
          },
        },
      }),
      prisma.gmailAccount.findFirst({
        where: { isConnected: true },
      }),
    ]);

    const urgentEmailsCount = emails.filter(
      (e) => !e.isRead && (e.aiPriority === "urgent" || e.aiSentiment === "frustrated")
    ).length;
    const scopeCreepCount = emails.filter((e) => e.isScopeCreep).length;
    const protectedRevenue = emails.reduce(
      (sum, e) => sum + (e.isScopeCreep && e.suggestedQuoteAmount ? e.suggestedQuoteAmount : 0),
      0
    );
    const overdueAmount = invoices
      .filter((i) => i.status === "overdue")
      .reduce((sum, i) => sum + i.amount, 0);
    const paidThisMonth = invoices
      .filter((i) => i.status === "paid")
      .reduce((sum, i) => sum + i.amount, 0);
    const openTasksCount = tasks.filter((t) => t.status !== "done").length;
    const openHours = tasks
      .filter((t) => t.status !== "done")
      .reduce((sum, t) => sum + (t.estimatedHours || 0), 0);

    return NextResponse.json({
      clients,
      emails,
      tasks,
      invoices,
      integrations: {
        geminiConfigured: isGeminiConfigured(),
        gmailOAuthConfigured: isGmailConfigured(),
        gmailConnected: Boolean(gmailAccount?.isConnected),
        gmailEmail: gmailAccount?.email || null,
        lastSyncAt: gmailAccount?.lastSyncAt || null,
      },
      metrics: {
        urgentEmailsCount,
        scopeCreepCount,
        protectedRevenue,
        overdueAmount,
        paidThisMonth,
        openTasksCount,
        openHours: Math.round(openHours * 10) / 10,
      },
    });
  } catch (error) {
    console.error("[GET /api/dashboard]", error);
    return NextResponse.json({ error: "Failed to load dashboard" }, { status: 500 });
  }
}

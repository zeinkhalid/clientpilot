import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { analyzeClientEmail } from "@/lib/ai";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { clientId, subject, emailBody } = body as {
      clientId: string;
      subject: string;
      emailBody: string;
    };

    if (!clientId || !subject?.trim() || !emailBody?.trim()) {
      return NextResponse.json(
        { error: "clientId, subject, and emailBody are required" },
        { status: 400 }
      );
    }

    const client = await prisma.client.findUnique({ where: { id: clientId } });
    if (!client) {
      return NextResponse.json({ error: "Client not found" }, { status: 404 });
    }

    const analysis = await analyzeClientEmail({
      senderName: client.name,
      senderEmail: client.email,
      subject: subject.trim(),
      body: emailBody.trim(),
      clientSow: client.sowSummary,
      clientTone: client.brandTone,
      hourlyRate: client.hourlyRate,
    });

    const createdEmail = await prisma.emailMessage.create({
      data: {
        clientId: client.id,
        senderName: client.name,
        senderEmail: client.email,
        subject: subject.trim(),
        snippet: emailBody.trim().slice(0, 140),
        body: emailBody.trim(),
        receivedAt: new Date(),
        isRead: false,
        aiSummary: analysis.summary,
        aiPriority: analysis.priority,
        aiSentiment: analysis.sentiment,
        isScopeCreep: analysis.isScopeCreep,
        scopeCreepReason: analysis.scopeCreepReason,
        suggestedQuoteAmount: analysis.suggestedQuoteAmount,
        suggestedReply: analysis.suggestedReply,
        isSimulated: true,
      },
      include: {
        client: true,
      },
    });

    const createdTasks = [];
    for (const t of analysis.extractedTasks) {
      const task = await prisma.task.create({
        data: {
          clientId: client.id,
          emailId: createdEmail.id,
          title: t.title,
          description: t.description,
          dueDate: t.dueInDays
            ? new Date(Date.now() + t.dueInDays * 24 * 60 * 60 * 1000)
            : null,
          priority: t.priority,
          estimatedHours: t.estimatedHours,
          isOutOfScope: t.isOutOfScope,
        },
      });
      createdTasks.push(task);
    }

    // Update client health & sentiment dynamically
    const healthDelta =
      analysis.sentiment === "frustrated"
        ? -14
        : analysis.sentiment === "urgent"
          ? -6
          : analysis.sentiment === "positive"
            ? 3
            : 0;
    const nextHealth = Math.max(25, Math.min(100, client.healthScore + healthDelta));

    await prisma.client.update({
      where: { id: client.id },
      data: {
        healthScore: nextHealth,
        sentiment:
          analysis.sentiment === "frustrated"
            ? "urgent"
            : analysis.sentiment === "urgent"
              ? "at_risk"
              : client.sentiment,
      },
    });

    return NextResponse.json({
      email: createdEmail,
      tasks: createdTasks,
      analysis,
    });
  } catch (error) {
    console.error("[POST /api/emails/simulate]", error);
    return NextResponse.json({ error: "Failed to analyze incoming email" }, { status: 500 });
  }
}

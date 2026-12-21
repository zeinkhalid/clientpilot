import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { clientId, title, description, dueDate, priority, estimatedHours, isOutOfScope } = body;

    if (!clientId || !title?.trim()) {
      return NextResponse.json({ error: "clientId and title are required" }, { status: 400 });
    }

    const task = await prisma.task.create({
      data: {
        clientId,
        title: title.trim(),
        description: description?.trim() || null,
        dueDate: dueDate ? new Date(dueDate) : null,
        priority: priority || "medium",
        estimatedHours: estimatedHours ? Number(estimatedHours) : null,
        isOutOfScope: Boolean(isOutOfScope),
      },
      include: {
        client: { select: { id: true, name: true, company: true, avatarColor: true } },
      },
    });

    return NextResponse.json({ task });
  } catch (error) {
    console.error("[POST /api/tasks]", error);
    return NextResponse.json({ error: "Failed to create task" }, { status: 500 });
  }
}

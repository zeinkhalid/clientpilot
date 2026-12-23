import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { clientId, amount, dueDate, description, invoiceNumber, status } = body as {
      clientId: string;
      amount: number;
      dueDate: string;
      description: string;
      invoiceNumber?: string;
      status?: string;
    };

    if (!clientId || !amount || !description?.trim()) {
      return NextResponse.json(
        { error: "clientId, amount, and description are required" },
        { status: 400 }
      );
    }

    const client = await prisma.client.findUnique({ where: { id: clientId } });
    if (!client) {
      return NextResponse.json({ error: "Client not found" }, { status: 404 });
    }

    const existingCount = await prisma.invoice.count();
    const generatedNumber =
      invoiceNumber?.trim() ||
      `INV-${new Date().getFullYear()}-${String(existingCount + 46).padStart(3, "0")}`;

    const invoice = await prisma.invoice.create({
      data: {
        clientId,
        invoiceNumber: generatedNumber,
        amount: Number(amount),
        currency: client.currency || "USD",
        status: status || "sent",
        dueDate: dueDate
          ? new Date(dueDate)
          : new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
        description: description.trim(),
      },
      include: {
        client: {
          select: { id: true, name: true, company: true, email: true, avatarColor: true },
        },
      },
    });

    return NextResponse.json({ invoice });
  } catch (error) {
    console.error("[POST /api/invoices]", error);
    return NextResponse.json({ error: "Failed to create invoice" }, { status: 500 });
  }
}

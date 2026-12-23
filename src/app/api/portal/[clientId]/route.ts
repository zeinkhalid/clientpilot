import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

/**
 * Privacy-safe client-facing portal feed.
 * Never exposes internal healthScore, sentiment, hourlyRate, or contract redFlags.
 */
export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ clientId: string }> }
) {
  try {
    const { clientId } = await context.params;
    const client = await prisma.client.findUnique({
      where: { id: clientId },
      select: {
        id: true,
        name: true,
        company: true,
        avatarColor: true,
        sowSummary: true,
        tasks: {
          where: { isOutOfScope: false },
          orderBy: [{ status: "asc" }, { dueDate: "asc" }],
          select: {
            id: true,
            title: true,
            description: true,
            dueDate: true,
            status: true,
            priority: true,
          },
        },
        invoices: {
          orderBy: { dueDate: "desc" },
          select: {
            id: true,
            invoiceNumber: true,
            amount: true,
            currency: true,
            status: true,
            dueDate: true,
            paidAt: true,
            description: true,
          },
        },
        contracts: {
          orderBy: { createdAt: "desc" },
          take: 1,
          select: {
            fileName: true,
            includedDeliverables: true,
            revisionLimit: true,
            paymentTerms: true,
          },
        },
      },
    });

    if (!client) {
      return NextResponse.json({ error: "Client portal not found" }, { status: 404 });
    }

    return NextResponse.json({ portal: client });
  } catch (error) {
    console.error("[GET /api/portal/[clientId]]", error);
    return NextResponse.json({ error: "Failed to load portal" }, { status: 500 });
  }
}

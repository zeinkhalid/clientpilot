import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string; contractId: string }> }
) {
  try {
    const { contractId } = await context.params;
    await prisma.contractDocument.delete({ where: { id: contractId } });
    return NextResponse.json({ deleted: true });
  } catch (error) {
    console.error("[DELETE /api/clients/[id]/contracts/[contractId]]", error);
    return NextResponse.json({ error: "Failed to delete contract" }, { status: 500 });
  }
}

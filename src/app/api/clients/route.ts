import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

const COLORS = ["#6366f1", "#f59e0b", "#10b981", "#ef4444", "#8b5cf6", "#06b6d4", "#ec4899"];

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { name, company, email, hourlyRate, retainerMonthly, sowSummary, brandTone } = body;

    if (!name?.trim() || !company?.trim() || !email?.trim()) {
      return NextResponse.json(
        { error: "name, company, and email are required" },
        { status: 400 }
      );
    }

    const cleanEmail = email.trim().toLowerCase();
    const domain = cleanEmail.split("@")[1] || "client.com";

    const client = await prisma.client.create({
      data: {
        name: name.trim(),
        company: company.trim(),
        email: cleanEmail,
        domain,
        avatarColor: COLORS[Math.floor(Math.random() * COLORS.length)],
        hourlyRate: hourlyRate ? Number(hourlyRate) : 75,
        retainerMonthly: retainerMonthly ? Number(retainerMonthly) : null,
        sowSummary:
          sowSummary?.trim() ||
          "Standard freelance engagement. Define deliverables here for automated scope-creep guard.",
        brandTone: brandTone?.trim() || "Professional and friendly",
      },
    });

    return NextResponse.json({ client });
  } catch (error) {
    console.error("[POST /api/clients]", error);
    return NextResponse.json({ error: "Failed to create client" }, { status: 500 });
  }
}

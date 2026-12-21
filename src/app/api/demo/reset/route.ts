import { NextResponse } from "next/server";
import { seedDemoData } from "@/lib/seed-data";

export async function POST() {
  try {
    const result = await seedDemoData(true);
    return NextResponse.json(result);
  } catch (error) {
    console.error("[POST /api/demo/reset]", error);
    return NextResponse.json({ error: "Failed to reset demo data" }, { status: 500 });
  }
}

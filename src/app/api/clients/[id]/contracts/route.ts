import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { extractContractText } from "@/lib/contract-parser";
import { analyzeContractDocument } from "@/lib/ai";

const MAX_FILE_BYTES = 8 * 1024 * 1024; // 8 MB

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id: clientId } = await context.params;
    const client = await prisma.client.findUnique({ where: { id: clientId } });
    if (!client) {
      return NextResponse.json({ error: "Client not found" }, { status: 404 });
    }

    const contentType = req.headers.get("content-type") || "";
    let fileName = "SOW-Contract.txt";
    let mimeType = "text/plain";
    let fileSize = 0;
    let extractedText = "";
    let pdfBase64: string | undefined;

    if (contentType.includes("multipart/form-data")) {
      const formData = await req.formData();
      const file = formData.get("file");

      if (!(file instanceof File)) {
        return NextResponse.json({ error: "Please attach a PDF, DOCX, TXT, or MD file." }, { status: 400 });
      }
      if (file.size > MAX_FILE_BYTES) {
        return NextResponse.json({ error: "File exceeds 8 MB limit." }, { status: 400 });
      }

      const arrayBuf = await file.arrayBuffer();
      const buffer = Buffer.from(arrayBuf);
      fileName = file.name || "contract.pdf";
      mimeType = file.type || "application/octet-stream";
      fileSize = buffer.length;

      const parsed = extractContractText(buffer, fileName, mimeType);
      extractedText = parsed.text;
      if (parsed.isPdf) {
        pdfBase64 = buffer.toString("base64");
      }
    } else {
      const body = await req.json();
      const pastedText = String(body.text || "").trim();
      fileName = String(body.fileName || "SOW-Contract.txt").trim();
      if (!pastedText) {
        return NextResponse.json({ error: "Contract text is required." }, { status: 400 });
      }
      extractedText = pastedText;
      fileSize = Buffer.byteLength(pastedText, "utf8");
      mimeType = "text/plain";
    }

    const analysis = await analyzeContractDocument({
      clientCompany: client.company,
      fileName,
      mimeType,
      extractedText,
      pdfBase64,
    });

    const contract = await prisma.contractDocument.create({
      data: {
        clientId: client.id,
        fileName,
        mimeType,
        fileSize,
        rawText: extractedText.slice(0, 30000),
        sowSummary: analysis.sowSummary,
        includedDeliverables: JSON.stringify(analysis.includedDeliverables),
        excludedItems: JSON.stringify(analysis.excludedItems),
        revisionLimit: analysis.revisionLimit,
        paymentTerms: analysis.paymentTerms,
        redFlags: JSON.stringify(analysis.redFlags),
        usedLiveAI: analysis.usedLiveAI,
      },
    });

    // Automatically sync Client's active SOW Guard summary with the uploaded contract!
    await prisma.client.update({
      where: { id: client.id },
      data: { sowSummary: analysis.sowSummary },
    });

    return NextResponse.json({
      contract,
      analysis,
    });
  } catch (error) {
    console.error("[POST /api/clients/[id]/contracts]", error);
    return NextResponse.json({ error: "Failed to parse and save contract" }, { status: 500 });
  }
}

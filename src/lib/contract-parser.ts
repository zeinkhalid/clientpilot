import { inflateRawSync } from "node:zlib";

/**
 * Extracts readable text from .docx (Office Open XML ZIP) using only Node's built-in zlib.
 */
function extractTextFromDocx(buffer: Buffer): string {
  // Locate local file headers (PK\x03\x04) in the ZIP buffer
  let offset = 0;
  while (offset + 30 <= buffer.length) {
    if (
      buffer[offset] === 0x50 &&
      buffer[offset + 1] === 0x4b &&
      buffer[offset + 2] === 0x03 &&
      buffer[offset + 3] === 0x04
    ) {
      const compressionMethod = buffer.readUInt16LE(offset + 8);
      const compressedSize = buffer.readUInt32LE(offset + 18);
      const fileNameLength = buffer.readUInt16LE(offset + 26);
      const extraFieldLength = buffer.readUInt16LE(offset + 28);
      const nameStart = offset + 30;
      const fileName = buffer.subarray(nameStart, nameStart + fileNameLength).toString("utf8");
      const dataStart = nameStart + fileNameLength + extraFieldLength;

      if (fileName === "word/document.xml" && compressedSize > 0) {
        const compressed = buffer.subarray(dataStart, dataStart + compressedSize);
        let xml = "";
        if (compressionMethod === 0) {
          xml = compressed.toString("utf8");
        } else if (compressionMethod === 8) {
          xml = inflateRawSync(compressed).toString("utf8");
        }
        return xml
          .replace(/<\/w:p>/g, "\n")
          .replace(/<[^>]+>/g, " ")
          .replace(/&amp;/g, "&")
          .replace(/&lt;/g, "<")
          .replace(/&gt;/g, ">")
          .replace(/&quot;/g, '"')
          .replace(/&#39;/g, "'")
          .replace(/[ \t]+/g, " ")
          .replace(/\n\s+/g, "\n")
          .trim();
      }

      if (compressedSize > 0) {
        offset = dataStart + compressedSize;
        continue;
      }
    }
    offset++;
  }
  return "";
}

/**
 * Lightweight fallback text extractor for uncompressed/simple PDFs when GEMINI_API_KEY is not set.
 * When GEMINI_API_KEY IS set, the raw PDF bytes are sent natively to Gemini 4 Hydrogen.
 */
function extractFallbackTextFromPdf(buffer: Buffer): string {
  const latin = buffer.toString("latin1");
  const chunks: string[] = [];

  // Extract parenthesized PDF text strings inside Tj / TJ operators
  const regex = /\(([^()\\]*(?:\\.[^()\\]*)*)\)\s*(?:Tj|'|")/g;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(latin)) !== null) {
    const cleaned = match[1]
      .replace(/\\n/g, "\n")
      .replace(/\\r/g, " ")
      .replace(/\\t/g, " ")
      .replace(/\\\(/g, "(")
      .replace(/\\\)/g, ")")
      .replace(/\\\\/g, "\\");
    if (cleaned.trim().length > 1) {
      chunks.push(cleaned.trim());
    }
  }

  return chunks.join(" ").replace(/\s+/g, " ").trim();
}

export function extractContractText(
  buffer: Buffer,
  fileName: string,
  mimeType: string
): { text: string; isPdf: boolean } {
  const lower = fileName.toLowerCase();

  if (lower.endsWith(".pdf") || mimeType === "application/pdf") {
    return {
      text: extractFallbackTextFromPdf(buffer),
      isPdf: true,
    };
  }

  if (
    lower.endsWith(".docx") ||
    mimeType === "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
  ) {
    return {
      text: extractTextFromDocx(buffer),
      isPdf: false,
    };
  }

  // .txt, .md, .csv, etc.
  return {
    text: buffer.toString("utf8").trim(),
    isPdf: false,
  };
}

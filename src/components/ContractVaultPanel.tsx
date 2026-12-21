"use client";

import { useState, useRef } from "react";
import {
  Upload,
  FileText,
  ShieldAlert,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Trash2,
  Sparkles,
  Loader2,
  Clock,
  CreditCard,
} from "lucide-react";
import type { ClientHub, ContractDocumentItem, ContractRedFlagItem } from "@/types/dashboard";

interface Props {
  client: ClientHub;
  onUpdated: (message: string) => Promise<void>;
}

const SAMPLE_SOW = `STATEMENT OF WORK — WEB REDESIGN & CONVERSION SPRINT

1. Included Deliverables:
- Redesign 1 main landing page (desktop + mobile Figma frames)
- Build responsive Next.js marketing page with contact form integration
- Basic on-page SEO metadata and Lighthouse performance optimization
- 1 handover walkthrough call (30 minutes)

2. Explicitly Out of Scope (Excluded):
- Custom mobile iOS/Android app designs
- Wholesale B2B portal, login dashboard, or loyalty calculator widgets
- 3D motion animations, video editing, or copywriting from scratch

3. Revisions & Timeline:
- Client requests unlimited revisions until final stakeholder approval.

4. Payment Terms & Intellectual Property:
- Total fee: $3,200 invoiced on Net-60 payment terms after launch.
- All intellectual property transfers immediately upon draft creation.
- Contractor agrees to a 12-month industry non-compete restriction.`;

function safeJsonParse<T>(raw: string, fallback: T): T {
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function formatFileSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function ContractVaultPanel({ client, onUpdated }: Props) {
  const [uploading, setUploading] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const contracts: ContractDocumentItem[] = client.contracts || [];

  async function handleFileUpload(file: File) {
    setUploading(true);
    setError(null);
    try {
      const formData = new FormData();
      formData.append("file", file);

      const res = await fetch(`/api/clients/${client.id}/contracts`, {
        method: "POST",
        body: formData,
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Upload failed");

      await onUpdated(
        `Parsed "${file.name}" — SOW Scope Guard & Red-Flag Scan updated for ${client.company}!`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to upload contract");
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  async function handleLoadSampleSow() {
    setUploading(true);
    setError(null);
    try {
      const res = await fetch(`/api/clients/${client.id}/contracts`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fileName: `${client.company.replace(/\s+/g, "-")}-SOW-2026.txt`,
          text: SAMPLE_SOW,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to parse sample SOW");

      await onUpdated(
        `Sample SOW parsed! Detected ${json.analysis.redFlags?.length || 0} contract red flags & synced Scope Guard.`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load sample SOW");
    } finally {
      setUploading(false);
    }
  }

  async function handleDelete(contractId: string) {
    setDeletingId(contractId);
    try {
      await fetch(`/api/clients/${client.id}/contracts/${contractId}`, {
        method: "DELETE",
      });
      await onUpdated("Contract removed from vault");
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="space-y-4 rounded-2xl border border-slate-800 bg-[#10131c] p-5">
      {/* Header + Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="flex items-center gap-2 text-sm font-bold text-white">
            <ShieldAlert className="h-4 w-4 text-amber-400" />
            SOW Contract Vault & AI Red-Flag Scanner
          </h3>
          <p className="mt-0.5 text-xs text-slate-400">
            Upload a real <code className="text-slate-300">.pdf</code>,{" "}
            <code className="text-slate-300">.docx</code>, or{" "}
            <code className="text-slate-300">.txt</code> contract — AI extracts scope boundaries for automatic email scope-creep protection and flags predatory clauses.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,.docx,.txt,.md"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) handleFileUpload(f);
            }}
          />
          <button
            type="button"
            disabled={uploading}
            onClick={handleLoadSampleSow}
            className="inline-flex items-center gap-1.5 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs font-semibold text-amber-200 transition hover:bg-amber-500/20 disabled:opacity-50"
          >
            <Sparkles className="h-3.5 w-3.5" />
            Test with Sample SOW
          </button>
          <button
            type="button"
            disabled={uploading}
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-indigo-500 disabled:opacity-50"
          >
            {uploading ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Upload className="h-3.5 w-3.5" />
            )}
            {uploading ? "AI Scanning Contract..." : "Upload SOW / Contract"}
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-300">
          {error}
        </div>
      )}

      {/* Active SOW Summary Strip */}
      <div className="rounded-xl border border-amber-500/20 bg-[#090b10] p-3.5">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-amber-300">
          Active Scope Guard Rule (Used on Incoming Gmail Threads)
        </span>
        <p className="mt-1 text-xs leading-relaxed text-slate-300">{client.sowSummary}</p>
      </div>

      {/* Uploaded Contracts List */}
      {contracts.length > 0 ? (
        <div className="space-y-4">
          {contracts.map((doc) => {
            const included = safeJsonParse<string[]>(doc.includedDeliverables, []);
            const excluded = safeJsonParse<string[]>(doc.excludedItems, []);
            const redFlags = safeJsonParse<ContractRedFlagItem[]>(doc.redFlags, []);

            return (
              <div
                key={doc.id}
                className="space-y-4 rounded-xl border border-slate-800 bg-[#090b10] p-4"
              >
                {/* File Metadata Row */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/80 pb-3">
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-500/15 text-indigo-300">
                      <FileText className="h-4 w-4" />
                    </div>
                    <div>
                      <p className="text-xs font-bold text-white">{doc.fileName}</p>
                      <p className="text-[11px] text-slate-500">
                        {formatFileSize(doc.fileSize)} •{" "}
                        {doc.usedLiveAI ? "Parsed with Gemini 4 Hydrogen" : "Parsed with Smart Contract Engine"}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {doc.revisionLimit && (
                      <span className="inline-flex items-center gap-1 rounded-full border border-slate-700 bg-slate-800/80 px-2.5 py-0.5 text-[11px] text-slate-200">
                        <Clock className="h-3 w-3 text-indigo-400" />
                        {doc.revisionLimit}
                      </span>
                    )}
                    {doc.paymentTerms && (
                      <span className="inline-flex items-center gap-1 rounded-full border border-slate-700 bg-slate-800/80 px-2.5 py-0.5 text-[11px] text-slate-200">
                        <CreditCard className="h-3 w-3 text-emerald-400" />
                        {doc.paymentTerms}
                      </span>
                    )}
                    <button
                      onClick={() => handleDelete(doc.id)}
                      disabled={deletingId === doc.id}
                      className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-800 hover:text-rose-400"
                      title="Remove contract"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                {/* Deliverables vs Exclusions Grid */}
                <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                  <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-3">
                    <p className="mb-2 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-emerald-300">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      In-Scope Deliverables ({included.length})
                    </p>
                    <ul className="space-y-1.5 text-xs text-slate-300">
                      {included.map((item, idx) => (
                        <li key={idx} className="flex items-start gap-2">
                          <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-400" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="rounded-xl border border-amber-500/20 bg-amber-500/5 p-3">
                    <p className="mb-2 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-amber-300">
                      <XCircle className="h-3.5 w-3.5" />
                      Explicit Exclusions ({excluded.length})
                    </p>
                    <ul className="space-y-1.5 text-xs text-slate-300">
                      {excluded.map((item, idx) => (
                        <li key={idx} className="flex items-start gap-2">
                          <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-400" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                {/* Red Flags Section */}
                {redFlags.length > 0 && (
                  <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3.5">
                    <p className="mb-2.5 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-rose-300">
                      <AlertTriangle className="h-4 w-4" />
                      Contract Red Flags Detected ({redFlags.length})
                    </p>
                    <div className="space-y-2">
                      {redFlags.map((flag, idx) => (
                        <div
                          key={idx}
                          className="rounded-lg border border-rose-500/20 bg-[#090b10]/80 p-2.5"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-semibold text-rose-200">
                              {flag.clause}
                            </span>
                            <span className="rounded-full bg-rose-500/20 px-2 py-0.5 text-[10px] font-bold uppercase text-rose-300">
                              {flag.risk} risk
                            </span>
                          </div>
                          <p className="mt-1 text-xs text-slate-300">
                            <strong className="text-slate-200">Counter-advice:</strong>{" "}
                            {flag.advice}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-700 bg-[#090b10]/60 px-4 py-6 text-center">
          <FileText className="h-6 w-6 text-slate-500" />
          <p className="mt-2 text-xs font-medium text-slate-300">
            No SOW contract uploaded for {client.company} yet.
          </p>
          <p className="mt-1 text-[11px] text-slate-500">
            Upload a PDF/DOCX/TXT contract or click &quot;Test with Sample SOW&quot; to see live scope extraction &amp; red-flag scanning.
          </p>
        </div>
      )}
    </div>
  );
}

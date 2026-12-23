"use client";

import { Suspense, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import {
  Sparkles,
  CheckCircle2,
  Clock,
  AlertCircle,
  FileText,
  Receipt,
  Calendar,
  ArrowLeft,
  Loader2,
  ShieldCheck,
} from "lucide-react";

interface PortalData {
  id: string;
  name: string;
  company: string;
  avatarColor: string;
  sowSummary: string;
  tasks: Array<{
    id: string;
    title: string;
    description: string | null;
    dueDate: string | null;
    status: string;
    priority: string;
  }>;
  invoices: Array<{
    id: string;
    invoiceNumber: string;
    amount: number;
    currency: string;
    status: string;
    dueDate: string;
    paidAt: string | null;
    description: string;
  }>;
  contracts: Array<{
    fileName: string;
    includedDeliverables: string;
    revisionLimit: string | null;
    paymentTerms: string | null;
  }>;
}

function formatDate(d: string | null) {
  if (!d) return "TBD";
  return new Date(d).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function statusPill(status: string) {
  switch (status) {
    case "done":
      return { label: "Completed", cls: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30" };
    case "in_progress":
      return { label: "In Progress", cls: "bg-indigo-500/15 text-indigo-300 border-indigo-500/30" };
    case "waiting_client":
      return {
        label: "Needs Your Sign-Off",
        cls: "bg-amber-500/15 text-amber-300 border-amber-500/30",
      };
    default:
      return { label: "Scheduled", cls: "bg-slate-800 text-slate-300 border-slate-700" };
  }
}

function ClientPortalContent() {
  const params = useParams<{ clientId: string }>();
  const [portal, setPortal] = useState<PortalData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!params?.clientId) return;
    fetch(`/api/portal/${params.clientId}`, { cache: "no-store" })
      .then(async (r) => {
        const json = await r.json();
        if (!r.ok) throw new Error(json.error || "Portal not found");
        setPortal(json.portal);
      })
      .catch((err) => setError(err instanceof Error ? err.message : "Unable to load portal"))
      .finally(() => setLoading(false));
  }, [params?.clientId]);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#090b10] text-slate-300">
        <Loader2 className="mr-2.5 h-5 w-5 animate-spin text-indigo-400" />
        <span className="text-sm">Loading client project portal...</span>
      </div>
    );
  }

  if (error || !portal) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#090b10] p-6 text-center">
        <AlertCircle className="h-8 w-8 text-rose-400" />
        <h1 className="mt-3 text-lg font-bold text-white">Portal Unavailable</h1>
        <p className="mt-1 text-sm text-slate-400">{error || "We could not find this client portal."}</p>
        <Link
          href="/"
          className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-500"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Command Center
        </Link>
      </div>
    );
  }

  const totalTasks = portal.tasks.length;
  const doneTasks = portal.tasks.filter((t) => t.status === "done").length;
  const waitingTasks = portal.tasks.filter((t) => t.status === "waiting_client").length;
  const progressPct = totalTasks > 0 ? Math.round((doneTasks / totalTasks) * 100) : 100;

  const latestContract = portal.contracts[0];
  let deliverables: string[] = [];
  if (latestContract?.includedDeliverables) {
    try {
      deliverables = JSON.parse(latestContract.includedDeliverables);
    } catch {
      deliverables = [];
    }
  }

  return (
    <div className="min-h-screen bg-[#090b10] text-slate-100">
      {/* Top Bar */}
      <header className="border-b border-slate-800/80 bg-[#0c0f17]/90 backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-3">
            <div
              className="flex h-10 w-10 items-center justify-center rounded-xl text-sm font-bold text-white shadow-lg"
              style={{ backgroundColor: portal.avatarColor }}
            >
              {portal.company.slice(0, 2).toUpperCase()}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base font-bold text-white">{portal.company}</h1>
                <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-semibold text-emerald-300">
                  <ShieldCheck className="h-3 w-3" />
                  Live Project Portal
                </span>
              </div>
              <p className="text-xs text-slate-400">Prepared for {portal.name} • Powered by ClientPilot</p>
            </div>
          </div>

          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-800 bg-[#090b10] px-3 py-1.5 text-xs font-medium text-slate-300 hover:bg-slate-800 hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Freelancer View
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-5xl space-y-6 px-6 py-8">
        {/* Progress Hero */}
        <div className="rounded-2xl border border-slate-800 bg-[#10131c] p-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-300">
                <Sparkles className="h-3.5 w-3.5" />
                Live Delivery Tracker
              </span>
              <h2 className="mt-1 text-2xl font-bold text-white">
                {doneTasks} of {totalTasks} Milestones Completed ({progressPct}%)
              </h2>
              <p className="mt-1 text-xs text-slate-400">
                {waitingTasks > 0
                  ? `${waitingTasks} item(s) currently waiting on your review or sign-off.`
                  : "All active work is moving on schedule."}
              </p>
            </div>

            <div className="flex items-center gap-3">
              <div className="rounded-xl border border-slate-800 bg-[#090b10] px-4 py-2.5 text-center">
                <p className="text-lg font-bold text-white">{totalTasks - doneTasks}</p>
                <p className="text-[11px] text-slate-400">In Flight</p>
              </div>
              <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/5 px-4 py-2.5 text-center">
                <p className="text-lg font-bold text-emerald-300">{doneTasks}</p>
                <p className="text-[11px] text-emerald-200/80">Completed</p>
              </div>
            </div>
          </div>

          <div className="mt-5 h-2.5 w-full overflow-hidden rounded-full bg-slate-800">
            <div
              className="h-full rounded-full transition-all"
              style={{ width: `${progressPct}%`, backgroundColor: portal.avatarColor }}
            />
          </div>
        </div>

        {/* Two-column layout */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          {/* Deliverables & Milestones */}
          <div className="space-y-3 lg:col-span-2">
            <h3 className="flex items-center gap-2 text-sm font-bold text-white">
              <Clock className="h-4 w-4 text-indigo-400" />
              Active Deliverables &amp; Timeline
            </h3>

            {portal.tasks.length > 0 ? (
              <div className="space-y-2.5">
                {portal.tasks.map((task) => {
                  const pill = statusPill(task.status);
                  return (
                    <div
                      key={task.id}
                      className="rounded-2xl border border-slate-800/90 bg-[#10131c] p-4"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="flex items-start gap-2.5">
                          <CheckCircle2
                            className={`mt-0.5 h-4 w-4 shrink-0 ${
                              task.status === "done" ? "text-emerald-400" : "text-slate-600"
                            }`}
                          />
                          <div>
                            <p
                              className={`text-sm font-semibold ${
                                task.status === "done"
                                  ? "text-slate-400 line-through"
                                  : "text-white"
                              }`}
                            >
                              {task.title}
                            </p>
                            {task.description && (
                              <p className="mt-1 text-xs text-slate-400">{task.description}</p>
                            )}
                          </div>
                        </div>

                        <span
                          className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${pill.cls}`}
                        >
                          {pill.label}
                        </span>
                      </div>

                      <div className="mt-3 flex items-center gap-2 text-[11px] text-slate-500">
                        <Calendar className="h-3.5 w-3.5" />
                        Target date: {formatDate(task.dueDate)}
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="rounded-2xl border border-slate-800 bg-[#10131c] p-6 text-center text-xs text-slate-400">
                No active milestones scheduled yet.
              </div>
            )}
          </div>

          {/* Scope & Invoices Sidebar */}
          <div className="space-y-6">
            {/* Agreed Scope */}
            <div className="rounded-2xl border border-slate-800 bg-[#10131c] p-4">
              <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-indigo-300">
                <FileText className="h-4 w-4" />
                Agreed Scope of Work
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-slate-300">{portal.sowSummary}</p>

              {deliverables.length > 0 && (
                <ul className="mt-3 space-y-1.5 border-t border-slate-800 pt-3 text-xs text-slate-300">
                  {deliverables.map((item, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-400" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {/* Invoices */}
            <div className="rounded-2xl border border-slate-800 bg-[#10131c] p-4">
              <h3 className="mb-3 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emerald-300">
                <Receipt className="h-4 w-4" />
                Invoices &amp; Billing
              </h3>
              <div className="space-y-2.5">
                {portal.invoices.length > 0 ? (
                  portal.invoices.map((inv) => (
                    <div
                      key={inv.id}
                      className="rounded-xl border border-slate-800 bg-[#090b10] p-3"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-white">{inv.invoiceNumber}</span>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase ${
                            inv.status === "paid"
                              ? "bg-emerald-500/20 text-emerald-300"
                              : inv.status === "overdue"
                                ? "bg-rose-500/20 text-rose-300"
                                : "bg-indigo-500/20 text-indigo-300"
                          }`}
                        >
                          {inv.status}
                        </span>
                      </div>
                      <p className="mt-1 text-[11px] text-slate-400">{inv.description}</p>
                      <div className="mt-2 flex items-center justify-between text-xs">
                        <span className="text-slate-500">Due {formatDate(inv.dueDate)}</span>
                        <span className="font-bold text-white">${inv.amount.toLocaleString()}</span>
                      </div>
                    </div>
                  ))
                ) : (
                  <p className="text-xs text-slate-500">No invoices issued yet.</p>
                )}
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

export default function ClientPortalPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#090b10] text-slate-300">
          <Loader2 className="mr-2.5 h-5 w-5 animate-spin text-indigo-400" />
          <span className="text-sm">Loading client project portal...</span>
        </div>
      }
    >
      <ClientPortalContent />
    </Suspense>
  );
}

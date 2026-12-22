"use client";

import { useState } from "react";
import {
  TrendingUp,
  DollarSign,
  Award,
  Sparkles,
  Copy,
  Check,
  AlertCircle,
  Loader2,
} from "lucide-react";
import type { DashboardData } from "@/types/dashboard";

interface Props {
  data: DashboardData;
  onToast: (msg: string) => void;
}

export function ProfitabilityView({ data, onToast }: Props) {
  const [draftingClientId, setDraftingClientId] = useState<string | null>(null);
  const [rateDraft, setRateDraft] = useState<{
    company: string;
    proposedRate: number;
    text: string;
  } | null>(null);
  const [copied, setCopied] = useState(false);

  const clientMetrics = data.clients.map((client) => {
    const clientInvoices = data.invoices.filter((i) => i.clientId === client.id);
    const clientTasks = data.tasks.filter((t) => t.clientId === client.id);
    const clientEmails = data.emails.filter((e) => e.clientId === client.id);

    const billedTotal =
      clientInvoices.reduce((sum, i) => sum + i.amount, 0) || client.retainerMonthly || 0;
    const taskHours = clientTasks.reduce((sum, t) => sum + (t.estimatedHours || 1.5), 0);
    const scopeCreepEvents = clientEmails.filter((e) => e.isScopeCreep).length;
    const adminOverheadHours = clientEmails.length * 0.75 + scopeCreepEvents * 3.5;
    const estimatedMonthlyHours = Math.max(8, Math.round((taskHours * 3 + adminOverheadHours) * 10) / 10);
    const effectiveHourlyRate =
      billedTotal > 0 ? Math.round(billedTotal / estimatedMonthlyHours) : client.hourlyRate;

    const rateDelta = effectiveHourlyRate - client.hourlyRate;
    const tier: "A" | "B" | "C" =
      effectiveHourlyRate >= 90 && client.healthScore >= 75
        ? "A"
        : effectiveHourlyRate >= 65
          ? "B"
          : "C";

    return {
      client,
      billedTotal,
      estimatedMonthlyHours,
      effectiveHourlyRate,
      rateDelta,
      scopeCreepEvents,
      tier,
    };
  });

  const sorted = [...clientMetrics].sort(
    (a, b) => b.effectiveHourlyRate - a.effectiveHourlyRate
  );
  const maxRate = Math.max(...sorted.map((m) => Math.max(m.effectiveHourlyRate, m.client.hourlyRate)), 100);
  const totalRetainerRunRate = data.clients.reduce((s, c) => s + (c.retainerMonthly || 0), 0);
  const avgEffectiveRate = Math.round(
    sorted.reduce((s, m) => s + m.effectiveHourlyRate, 0) / Math.max(1, sorted.length)
  );

  async function handleDraftRateIncrease(clientId: string, company: string, currentRate: number) {
    setDraftingClientId(clientId);
    try {
      const targetRate = Math.round(currentRate * 1.2);
      const res = await fetch(`/api/clients/${clientId}/rate-increase`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ targetRate }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      setRateDraft({
        company,
        proposedRate: json.proposedRate,
        text: json.draft,
      });
      onToast(`Drafted +20% rate-increase email for ${company}`);
    } catch {
      onToast("Failed to draft rate-increase email");
    } finally {
      setDraftingClientId(null);
    }
  }

  function handleCopy(text: string) {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-medium text-emerald-300">
          <TrendingUp className="h-3 w-3" />
          Real Hourly Rate Truth Engine
        </span>
        <h2 className="mt-2 text-2xl font-bold text-white">
          Client Profitability &amp; Effective Hourly Rate
        </h2>
        <p className="mt-1 text-xs text-slate-400">
          Factors in hidden inbox admin time, revision overhead, and scope-creep drag to reveal which clients actually earn you the most per hour.
        </p>
      </div>

      {/* Top Metrics */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-emerald-500/20 bg-[#10131c] p-4">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Monthly Retainer Run-Rate</span>
            <DollarSign className="h-4 w-4 text-emerald-400" />
          </div>
          <p className="mt-2 text-2xl font-bold text-white">
            ${totalRetainerRunRate.toLocaleString()}/mo
          </p>
          <p className="mt-1 text-xs text-emerald-300">
            Across {data.clients.filter((c) => c.retainerMonthly).length} active retainers
          </p>
        </div>

        <div className="rounded-2xl border border-indigo-500/20 bg-[#10131c] p-4">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Avg Effective Hourly Rate</span>
            <Award className="h-4 w-4 text-indigo-400" />
          </div>
          <p className="mt-2 text-2xl font-bold text-white">${avgEffectiveRate}/hr</p>
          <p className="mt-1 text-xs text-indigo-300">
            Net of email overhead &amp; scope creep
          </p>
        </div>

        <div className="rounded-2xl border border-amber-500/20 bg-[#10131c] p-4">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Scope Creep Revenue Saved</span>
            <Sparkles className="h-4 w-4 text-amber-400" />
          </div>
          <p className="mt-2 text-2xl font-bold text-white">
            +${data.metrics.protectedRevenue.toLocaleString()}
          </p>
          <p className="mt-1 text-xs text-amber-300">
            Caught automatically by SOW Guard
          </p>
        </div>
      </div>

      {/* Rate Increase Email Draft Box */}
      {rateDraft && (
        <div className="rounded-2xl border border-indigo-500/40 bg-indigo-500/10 p-5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-indigo-200">
              AI Rate-Increase Notice — {rateDraft.company} (New Rate: ${rateDraft.proposedRate}/hr)
            </span>
            <button
              onClick={() => handleCopy(rateDraft.text)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-500"
            >
              {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              {copied ? "Copied" : "Copy Email"}
            </button>
          </div>
          <textarea
            rows={6}
            value={rateDraft.text}
            onChange={(e) => setRateDraft({ ...rateDraft, text: e.target.value })}
            className="mt-3 w-full rounded-xl border border-indigo-500/30 bg-[#090b10] p-3.5 text-sm text-slate-100 focus:outline-none"
          />
        </div>
      )}

      {/* Client Tier Ranking Cards */}
      <div className="space-y-3">
        {sorted.map((item) => {
          const pct = Math.min(100, Math.round((item.effectiveHourlyRate / maxRate) * 100));
          const tierStyle =
            item.tier === "A"
              ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-300"
              : item.tier === "B"
                ? "border-indigo-500/40 bg-indigo-500/15 text-indigo-300"
                : "border-amber-500/40 bg-amber-500/15 text-amber-300";

          return (
            <div
              key={item.client.id}
              className="rounded-2xl border border-slate-800/90 bg-[#10131c] p-5"
            >
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div
                    className="flex h-10 w-10 items-center justify-center rounded-xl text-sm font-bold text-white"
                    style={{ backgroundColor: item.client.avatarColor }}
                  >
                    {item.client.company.slice(0, 2).toUpperCase()}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-sm font-bold text-white">{item.client.company}</h3>
                      <span
                        className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${tierStyle}`}
                      >
                        {item.tier}-Tier Client
                      </span>
                      {item.scopeCreepEvents > 0 && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] font-semibold text-amber-300">
                          <AlertCircle className="h-3 w-3" />
                          Scope drag
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 text-xs text-slate-400">
                      Billed: ${item.billedTotal.toLocaleString()} • Est. Effort:{" "}
                      {item.estimatedMonthlyHours} hrs • Target Rate: ${item.client.hourlyRate}/hr
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-4">
                  <div className="text-right">
                    <p className="text-lg font-bold text-white">${item.effectiveHourlyRate}/hr</p>
                    <p
                      className={`text-[11px] font-medium ${
                        item.rateDelta >= 0 ? "text-emerald-400" : "text-rose-400"
                      }`}
                    >
                      {item.rateDelta >= 0 ? `+${item.rateDelta}` : item.rateDelta} vs target
                    </p>
                  </div>

                  <button
                    disabled={draftingClientId === item.client.id}
                    onClick={() =>
                      handleDraftRateIncrease(
                        item.client.id,
                        item.client.company,
                        item.client.hourlyRate
                      )
                    }
                    className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-500/40 bg-indigo-500/15 px-3 py-2 text-xs font-semibold text-indigo-200 transition hover:bg-indigo-500/25 disabled:opacity-50"
                  >
                    {draftingClientId === item.client.id ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Sparkles className="h-3.5 w-3.5" />
                    )}
                    Draft +20% Raise
                  </button>
                </div>
              </div>

              {/* Effective Hourly Rate Bar */}
              <div className="mt-4">
                <div className="h-2 w-full overflow-hidden rounded-full bg-slate-800">
                  <div
                    className="h-full rounded-full transition-all"
                    style={{
                      width: `${pct}%`,
                      backgroundColor: item.client.avatarColor,
                    }}
                  />
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

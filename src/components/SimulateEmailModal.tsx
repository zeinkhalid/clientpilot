"use client";

import { useState } from "react";
import { Sparkles, X, Send, ShieldAlert, Flame, Clock } from "lucide-react";
import type { ClientHub } from "@/types/dashboard";

interface Props {
  clients: ClientHub[];
  onClose: () => void;
  onSimulated: (emailId: string) => void;
}

const PRESETS = [
  {
    label: "Scope Creep Request",
    icon: ShieldAlert,
    color: "text-amber-400 border-amber-500/30 bg-amber-500/10",
    subject: "Quick favor — can we also add an animated mobile app preview?",
    body: "Hey Alex! The stakeholders loved your work so far. One quick favor before Friday: could we also add a custom 3D motion animation section and redesign the pricing calculator page? Shouldn't take too long right? Thanks!",
  },
  {
    label: "Urgent Frustrated Client",
    icon: Flame,
    color: "text-rose-400 border-rose-500/30 bg-rose-500/10",
    subject: "Checkout button is broken on mobile — need this fixed ASAP",
    body: "Hi Alex, I sent a message earlier and haven't heard back yet. Our ad campaign just went live and mobile users are reporting the checkout CTA is broken. This is unacceptable for launch day—please jump on this immediately and give me an ETA.",
  },
  {
    label: "Buried Deadline Shift",
    icon: Clock,
    color: "text-indigo-400 border-indigo-500/30 bg-indigo-500/10",
    subject: "Re: Checking in on assets",
    body: "Hey! Thanks for the update earlier. Just a quick heads-up that leadership moved our investor board meeting up to tomorrow afternoon, so we'll need the final exported deck and KPI summary by tomorrow 11:00 AM sharp.",
  },
];

export function SimulateEmailModal({ clients, onClose, onSimulated }: Props) {
  const [clientId, setClientId] = useState(clients[0]?.id || "");
  const [subject, setSubject] = useState(PRESETS[0].subject);
  const [emailBody, setEmailBody] = useState(PRESETS[0].body);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const selectedClient = clients.find((c) => c.id === clientId);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!clientId || !subject.trim() || !emailBody.trim()) return;

    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/emails/simulate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ clientId, subject, emailBody }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to simulate email");
      onSimulated(data.email.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <div className="w-full max-w-2xl rounded-2xl border border-slate-800 bg-[#10131c] shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-800 px-6 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-500/20 text-indigo-400">
              <Sparkles className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-white">
                Simulate Incoming Client Email
              </h2>
              <p className="text-xs text-slate-400">
                Watch ClientPilot AI triage urgency, check SOW scope creep, extract tasks & draft a reply live.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-6">
          <div>
            <label className="mb-2 block text-xs font-medium uppercase tracking-wider text-slate-400">
              Quick Demo Scenarios
            </label>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              {PRESETS.map((preset) => {
                const Icon = preset.icon;
                return (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => {
                      setSubject(preset.subject);
                      setEmailBody(preset.body);
                    }}
                    className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-left text-xs font-medium transition hover:brightness-110 ${preset.color}`}
                  >
                    <Icon className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">{preset.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-300">
              From Client
            </label>
            <select
              value={clientId}
              onChange={(e) => setClientId(e.target.value)}
              className="w-full rounded-xl border border-slate-800 bg-[#090b10] px-3.5 py-2.5 text-sm text-white focus:border-indigo-500 focus:outline-none"
            >
              {clients.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} — {c.company} ({c.email})
                </option>
              ))}
            </select>
            {selectedClient && (
              <p className="mt-1.5 rounded-lg border border-slate-800/80 bg-slate-900/50 px-3 py-2 text-xs text-slate-400">
                <span className="font-semibold text-slate-300">Active SOW Guard:</span>{" "}
                {selectedClient.sowSummary}
              </p>
            )}
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-300">
              Email Subject
            </label>
            <input
              type="text"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              required
              className="w-full rounded-xl border border-slate-800 bg-[#090b10] px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
              placeholder="e.g., Quick question about launch..."
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-300">
              Email Body
            </label>
            <textarea
              rows={4}
              value={emailBody}
              onChange={(e) => setEmailBody(e.target.value)}
              required
              className="w-full rounded-xl border border-slate-800 bg-[#090b10] px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
              placeholder="Paste or type a realistic client email..."
            />
          </div>

          {error && (
            <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
              {error}
            </div>
          )}

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-800 px-4 py-2 text-sm font-medium text-slate-300 hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-500 disabled:opacity-50"
            >
              <Send className="h-4 w-4" />
              {loading ? "AI Analyzing Email..." : "Deliver & Run AI Triage"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

"use client";

import { useState, useEffect, useCallback } from "react";
import {
  LayoutDashboard,
  Inbox,
  Users,
  CheckSquare,
  Receipt,
  Sparkles,
  ShieldAlert,
  Flame,
  Clock,
  Mail,
  RefreshCw,
  Settings,
  Plus,
  Copy,
  Check,
  Send,
  AlertTriangle,
  TrendingUp,
  Search,
  Calendar,
  FileText,
  DollarSign,
  CheckCircle2,
  Circle,
  Loader2,
  BarChart3,
  MessageSquareText,
  ExternalLink,
} from "lucide-react";
import type { DashboardData, EmailItem } from "@/types/dashboard";
import { SimulateEmailModal } from "./SimulateEmailModal";
import { SetupModal } from "./SetupModal";
import { AddClientModal } from "./AddClientModal";
import { AddTaskModal } from "./AddTaskModal";
import { AddInvoiceModal } from "./AddInvoiceModal";
import { ContractVaultPanel } from "./ContractVaultPanel";
import { CopilotDrawer } from "./CopilotDrawer";
import { ProfitabilityView } from "./ProfitabilityView";

type TabId = "overview" | "inbox" | "clients" | "tasks" | "invoices" | "analytics";

function formatRelativeTime(dateStr: string) {
  const diffMs = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
}

function formatShortDate(dateStr: string | null) {
  if (!dateStr) return "No due date";
  const d = new Date(dateStr);
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

function sentimentBadge(sentiment: string) {
  switch (sentiment) {
    case "frustrated":
      return "border-rose-500/40 bg-rose-500/15 text-rose-300";
    case "urgent":
      return "border-orange-500/40 bg-orange-500/15 text-orange-300";
    case "positive":
      return "border-emerald-500/40 bg-emerald-500/15 text-emerald-300";
    default:
      return "border-slate-700 bg-slate-800/80 text-slate-300";
  }
}

function priorityBadge(priority: string) {
  switch (priority) {
    case "urgent":
      return "bg-rose-500/20 text-rose-300 border-rose-500/30";
    case "high":
      return "bg-amber-500/20 text-amber-300 border-amber-500/30";
    case "low":
      return "bg-slate-800 text-slate-400 border-slate-700";
    default:
      return "bg-indigo-500/15 text-indigo-300 border-indigo-500/30";
  }
}

export function CommandCenter() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<TabId>("overview");
  const [selectedEmailId, setSelectedEmailId] = useState<string | null>(null);
  const [selectedClientId, setSelectedClientId] = useState<string | null>(null);
  const [taskFilter, setTaskFilter] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");

  // Modals
  const [showSimulate, setShowSimulate] = useState(false);
  const [showSetup, setShowSetup] = useState(false);
  const [showAddClient, setShowAddClient] = useState(false);
  const [showAddTask, setShowAddTask] = useState(false);
  const [showAddInvoice, setShowAddInvoice] = useState(false);
  const [showCopilot, setShowCopilot] = useState(false);

  // Interactive states
  const [draftText, setDraftText] = useState("");
  const [draftLoading, setDraftLoading] = useState(false);
  const [syncingGmail, setSyncingGmail] = useState(false);
  const [weeklyDraft, setWeeklyDraft] = useState<{ clientId: string; text: string } | null>(null);
  const [weeklyLoading, setWeeklyLoading] = useState(false);
  const [invoiceChaseDraft, setInvoiceChaseDraft] = useState<{
    invoiceId: string;
    invoiceNumber: string;
    clientEmail: string;
    text: string;
  } | null>(null);
  const [chasingInvoiceId, setChasingInvoiceId] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => setToast((curr) => (curr === msg ? null : curr)), 4000);
  }, []);

  const fetchDashboard = useCallback(async () => {
    try {
      const res = await fetch("/api/dashboard", { cache: "no-store" });
      if (!res.ok) throw new Error("Failed to fetch");
      const json = (await res.json()) as DashboardData;
      setData(json);
      setSelectedEmailId((prev) => prev ?? json.emails[0]?.id ?? null);
      setSelectedClientId((prev) => prev ?? json.clients[0]?.id ?? null);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboard();
  }, [fetchDashboard]);

  const selectedEmail: EmailItem | undefined = data?.emails.find(
    (e) => e.id === selectedEmailId
  );

  useEffect(() => {
    if (selectedEmail) {
      setDraftText(selectedEmail.suggestedReply || "");
    }
  }, [selectedEmail]);

  async function handleRegenerateDraft(
    emailId: string,
    intent: "standard" | "scope_pushback" | "payment_chase"
  ) {
    setDraftLoading(true);
    try {
      const res = await fetch(`/api/emails/${emailId}/draft`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ intent }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      setDraftText(json.draft);
      showToast(
        json.usedLiveAI
          ? "Draft regenerated with Gemini 4 Hydrogen"
          : "Draft regenerated (Smart Fallback Mode)"
      );
      await fetchDashboard();
    } catch {
      showToast("Failed to regenerate draft");
    } finally {
      setDraftLoading(false);
    }
  }

  async function handleSaveToGmailDraft(emailId: string) {
    setDraftLoading(true);
    try {
      const res = await fetch(`/api/emails/${emailId}/draft`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customDraft: draftText,
          pushToGmail: true,
          markRead: true,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      showToast(
        json.pushedToGmail
          ? "Saved directly to your live Gmail Drafts!"
          : "Draft saved in Demo Mode (Connect Gmail in Setup to push live)"
      );
      await fetchDashboard();
    } catch {
      showToast("Failed to save draft");
    } finally {
      setDraftLoading(false);
    }
  }

  async function handleToggleTaskStatus(taskId: string, nextStatus: string) {
    try {
      await fetch(`/api/tasks/${taskId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      await fetchDashboard();
    } catch {
      showToast("Could not update task");
    }
  }

  async function handleGenerateWeeklyUpdate(clientId: string) {
    setWeeklyLoading(true);
    try {
      const res = await fetch(`/api/clients/${clientId}/weekly-update`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pushToGmail: false }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      setWeeklyDraft({ clientId, text: json.draft });
      showToast("Friday Weekly Progress Update generated!");
    } catch {
      showToast("Failed to generate weekly update");
    } finally {
      setWeeklyLoading(false);
    }
  }

  async function handleChaseInvoice(invoiceId: string, invoiceNumber: string, clientEmail: string) {
    setChasingInvoiceId(invoiceId);
    try {
      const res = await fetch(`/api/invoices/${invoiceId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "chase", pushToGmail: true }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      setInvoiceChaseDraft({
        invoiceId,
        invoiceNumber,
        clientEmail,
        text: json.draft,
      });
      showToast(
        json.pushedToGmail
          ? `Payment chase draft for ${invoiceNumber} pushed to Gmail!`
          : `Polite payment reminder drafted for ${invoiceNumber}`
      );
      await fetchDashboard();
    } catch {
      showToast("Failed to draft payment reminder");
    } finally {
      setChasingInvoiceId(null);
    }
  }

  async function handleMarkInvoicePaid(invoiceId: string) {
    try {
      await fetch(`/api/invoices/${invoiceId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "update_status", status: "paid" }),
      });
      showToast("Invoice marked as Paid!");
      await fetchDashboard();
    } catch {
      showToast("Failed to update invoice");
    }
  }

  async function handleSyncGmail() {
    setSyncingGmail(true);
    try {
      const res = await fetch("/api/gmail/sync", { method: "POST" });
      const json = await res.json();
      showToast(json.message || "Sync complete");
      await fetchDashboard();
    } catch {
      showToast("Gmail sync failed");
    } finally {
      setSyncingGmail(false);
    }
  }

  async function handleResetDemo() {
    await fetch("/api/demo/reset", { method: "POST" });
    setWeeklyDraft(null);
    setInvoiceChaseDraft(null);
    setSelectedEmailId(null);
    await fetchDashboard();
    showToast("Demo workspace reset to fresh Tuesday scenario");
  }

  function handleCopy(text: string) {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  if (loading || !data) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#090b10]">
        <div className="flex items-center gap-3 text-slate-300">
          <Loader2 className="h-5 w-5 animate-spin text-indigo-400" />
          <span className="text-sm font-medium">Loading ClientPilot Command Center...</span>
        </div>
      </div>
    );
  }

  const q = searchQuery.trim().toLowerCase();
  const filteredEmails = data.emails.filter(
    (e) =>
      !q ||
      e.subject.toLowerCase().includes(q) ||
      e.client.company.toLowerCase().includes(q) ||
      e.senderName.toLowerCase().includes(q) ||
      e.body.toLowerCase().includes(q)
  );
  const filteredTasks = data.tasks.filter((t) => {
    const matchesFilter = taskFilter === "all" || t.status === taskFilter;
    const matchesSearch =
      !q ||
      t.title.toLowerCase().includes(q) ||
      (t.client?.company.toLowerCase().includes(q) ?? false);
    return matchesFilter && matchesSearch;
  });

  const activeClient = data.clients.find((c) => c.id === selectedClientId) || data.clients[0];

  const navItems: Array<{ id: TabId; label: string; icon: typeof LayoutDashboard; badge?: number }> = [
    { id: "overview", label: "Command Center", icon: LayoutDashboard },
    {
      id: "inbox",
      label: "Smart Inbox",
      icon: Inbox,
      badge: data.emails.filter((e) => !e.isRead).length,
    },
    { id: "clients", label: "Client Hubs", icon: Users, badge: data.clients.length },
    { id: "tasks", label: "Master Tasks", icon: CheckSquare, badge: data.metrics.openTasksCount },
    {
      id: "invoices",
      label: "Invoices & Cash",
      icon: Receipt,
      badge: data.invoices.filter((i) => i.status === "overdue").length,
    },
    { id: "analytics", label: "Profitability", icon: BarChart3 },
  ];

  return (
    <div className="flex h-screen overflow-hidden bg-[#090b10] text-slate-100">
      {/* Sidebar */}
      <aside className="flex w-64 shrink-0 flex-col border-r border-slate-800/80 bg-[#0c0f17]">
        {/* Brand */}
        <div className="flex items-center gap-2.5 border-b border-slate-800/80 px-5 py-4">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 shadow-lg shadow-indigo-500/20">
            <Sparkles className="h-5 w-5 text-white" />
          </div>
          <div>
            <h1 className="text-sm font-bold tracking-tight text-white">ClientPilot</h1>
            <p className="text-[11px] text-slate-400">Gmail Freelancer OS</p>
          </div>
        </div>

        {/* Nav */}
        <nav className="space-y-1 p-3">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-sm font-medium transition ${
                  active
                    ? "bg-indigo-600/15 text-indigo-300 ring-1 ring-indigo-500/30"
                    : "text-slate-400 hover:bg-slate-800/60 hover:text-slate-200"
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Icon className="h-4 w-4" />
                  {item.label}
                </span>
                {item.badge !== undefined && item.badge > 0 && (
                  <span
                    className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                      item.id === "invoices"
                        ? "bg-rose-500/20 text-rose-300"
                        : active
                          ? "bg-indigo-500/25 text-indigo-200"
                          : "bg-slate-800 text-slate-300"
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Client Quick Switcher */}
        <div className="mt-2 flex-1 overflow-y-auto border-t border-slate-800/80 px-3 py-3">
          <div className="mb-2 flex items-center justify-between px-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Active Clients
            </span>
            <button
              onClick={() => setShowAddClient(true)}
              className="rounded p-0.5 text-slate-400 hover:bg-slate-800 hover:text-white"
              title="Add Client Hub"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="space-y-1">
            {data.clients.map((client) => (
              <button
                key={client.id}
                onClick={() => {
                  setSelectedClientId(client.id);
                  setActiveTab("clients");
                }}
                className={`flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-xs transition ${
                  activeTab === "clients" && selectedClientId === client.id
                    ? "bg-slate-800 text-white"
                    : "text-slate-400 hover:bg-slate-800/50 hover:text-slate-200"
                }`}
              >
                <span className="flex items-center gap-2 truncate">
                  <span
                    className="h-2 w-2 shrink-0 rounded-full"
                    style={{ backgroundColor: client.avatarColor }}
                  />
                  <span className="truncate font-medium">{client.company}</span>
                </span>
                <span
                  className={`ml-2 shrink-0 rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                    client.healthScore < 65
                      ? "bg-rose-500/20 text-rose-300"
                      : client.healthScore < 80
                        ? "bg-amber-500/20 text-amber-300"
                        : "bg-emerald-500/15 text-emerald-300"
                  }`}
                >
                  {client.healthScore}%
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* Gmail Status Footer */}
        <div className="border-t border-slate-800/80 p-3">
          <div className="rounded-xl border border-slate-800 bg-[#090b10] p-3">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-xs font-semibold text-white">
                <Mail className="h-3.5 w-3.5 text-indigo-400" />
                {data.integrations.gmailConnected ? "Live Gmail" : "Demo Inbox"}
              </span>
              <span
                className={`h-2 w-2 rounded-full ${
                  data.integrations.gmailConnected ? "bg-emerald-400" : "bg-amber-400"
                }`}
              />
            </div>
            <p className="mt-1 truncate text-[11px] text-slate-400">
              {data.integrations.gmailConnected
                ? data.integrations.gmailEmail
                : data.integrations.geminiConfigured
                  ? "Gemini 4 Live • Demo Emails"
                  : "Demo Mode • Local SQLite"}
            </p>
            <div className="mt-2.5 flex gap-1.5">
              {data.integrations.gmailConnected ? (
                <button
                  onClick={handleSyncGmail}
                  disabled={syncingGmail}
                  className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-indigo-600/20 px-2 py-1.5 text-[11px] font-medium text-indigo-300 hover:bg-indigo-600/30"
                >
                  <RefreshCw className={`h-3 w-3 ${syncingGmail ? "animate-spin" : ""}`} />
                  Sync
                </button>
              ) : (
                <button
                  onClick={() => setShowSetup(true)}
                  className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-slate-800 px-2 py-1.5 text-[11px] font-medium text-slate-200 hover:bg-slate-700"
                >
                  <Settings className="h-3 w-3" />
                  Connect Gmail
                </button>
              )}
            </div>
          </div>
        </div>
      </aside>

      {/* Main Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Bar */}
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800/80 bg-[#0c0f17]/80 px-6 py-3.5 backdrop-blur">
          <div className="relative w-full max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search clients, threads, SOWs, or tasks..."
              className="w-full rounded-xl border border-slate-800 bg-[#090b10] py-2 pl-9 pr-3 text-xs text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-2.5">
            <button
              onClick={() => setShowCopilot(true)}
              className="inline-flex items-center gap-2 rounded-xl border border-indigo-500/40 bg-indigo-500/15 px-3.5 py-2 text-xs font-semibold text-indigo-200 transition hover:bg-indigo-500/25"
            >
              <MessageSquareText className="h-3.5 w-3.5" />
              Ask AI Copilot
            </button>
            <button
              onClick={() => setShowSimulate(true)}
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-4 py-2 text-xs font-semibold text-white shadow-lg shadow-indigo-600/20 transition hover:brightness-110"
            >
              <Sparkles className="h-3.5 w-3.5" />
              Simulate Incoming Email
            </button>
            <button
              onClick={() => setShowSetup(true)}
              className="rounded-xl border border-slate-800 bg-[#090b10] p-2 text-slate-400 hover:border-slate-700 hover:text-white"
              title="Gmail & Gemini Setup"
            >
              <Settings className="h-4 w-4" />
            </button>
          </div>
        </header>

        {/* Main Content */}
        <main className="flex-1 overflow-y-auto p-6">
          {/* ================= OVERVIEW TAB ================= */}
          {activeTab === "overview" && (
            <div className="mx-auto max-w-6xl space-y-6">
              {/* Header */}
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-500/30 bg-indigo-500/10 px-2.5 py-0.5 text-[11px] font-medium text-indigo-300">
                    <Sparkles className="h-3 w-3" />
                    AI Morning Briefing • {data.clients.length} Active Clients
                  </span>
                  <h2 className="mt-2 text-2xl font-bold tracking-tight text-white">
                    Good morning, Alex — here&apos;s what matters right now.
                  </h2>
                </div>
                {data.metrics.openHours >= 10 && (
                  <div className="flex items-center gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3.5 py-2 text-xs text-amber-200">
                    <AlertTriangle className="h-4 w-4 shrink-0 text-amber-400" />
                    <span>
                      <strong>Workload Radar:</strong> {data.metrics.openHours} hrs queued across{" "}
                      {data.clients.length} clients this week.
                    </span>
                  </div>
                )}
              </div>

              {/* KPI Grid */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div className="rounded-2xl border border-rose-500/20 bg-[#10131c] p-4">
                  <div className="flex items-center justify-between text-xs text-slate-400">
                    <span>Urgent / Frustrated</span>
                    <Flame className="h-4 w-4 text-rose-400" />
                  </div>
                  <p className="mt-2 text-2xl font-bold text-white">
                    {data.metrics.urgentEmailsCount}
                  </p>
                  <p className="mt-1 text-xs text-rose-300">
                    Needs immediate reply to protect retainers
                  </p>
                </div>

                <div className="rounded-2xl border border-amber-500/20 bg-[#10131c] p-4">
                  <div className="flex items-center justify-between text-xs text-slate-400">
                    <span>Scope Creep Caught</span>
                    <ShieldAlert className="h-4 w-4 text-amber-400" />
                  </div>
                  <p className="mt-2 text-2xl font-bold text-white">
                    +${data.metrics.protectedRevenue.toLocaleString()}
                  </p>
                  <p className="mt-1 text-xs text-amber-300">
                    {data.metrics.scopeCreepCount} out-of-SOW request(s) flagged
                  </p>
                </div>

                <div className="rounded-2xl border border-emerald-500/20 bg-[#10131c] p-4">
                  <div className="flex items-center justify-between text-xs text-slate-400">
                    <span>Overdue Invoices</span>
                    <DollarSign className="h-4 w-4 text-emerald-400" />
                  </div>
                  <p className="mt-2 text-2xl font-bold text-white">
                    ${data.metrics.overdueAmount.toLocaleString()}
                  </p>
                  <p className="mt-1 text-xs text-emerald-300">
                    ${data.metrics.paidThisMonth.toLocaleString()} collected this month
                  </p>
                </div>

                <div className="rounded-2xl border border-indigo-500/20 bg-[#10131c] p-4">
                  <div className="flex items-center justify-between text-xs text-slate-400">
                    <span>Extracted Action Queue</span>
                    <Clock className="h-4 w-4 text-indigo-400" />
                  </div>
                  <p className="mt-2 text-2xl font-bold text-white">
                    {data.metrics.openTasksCount} tasks
                  </p>
                  <p className="mt-1 text-xs text-indigo-300">
                    ~{data.metrics.openHours} est. hours across all clients
                  </p>
                </div>
              </div>

              {/* Two-column Command View */}
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
                {/* Priority Action Queue */}
                <div className="space-y-3 lg:col-span-2">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-semibold text-white">
                      Today&apos;s AI-Triaged Action Queue
                    </h3>
                    <button
                      onClick={() => setActiveTab("inbox")}
                      className="text-xs font-medium text-indigo-400 hover:text-indigo-300"
                    >
                      Open Smart Inbox →
                    </button>
                  </div>

                  <div className="space-y-3">
                    {data.emails.slice(0, 4).map((email) => (
                      <div
                        key={email.id}
                        onClick={() => {
                          setSelectedEmailId(email.id);
                          setActiveTab("inbox");
                        }}
                        className="group cursor-pointer rounded-2xl border border-slate-800/90 bg-[#10131c] p-4 transition hover:border-indigo-500/50 hover:bg-[#131724]"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span
                              className="h-2.5 w-2.5 rounded-full"
                              style={{ backgroundColor: email.client.avatarColor }}
                            />
                            <span className="text-xs font-semibold text-white">
                              {email.client.company}
                            </span>
                            <span className="text-xs text-slate-500">• {email.senderName}</span>
                          </div>
                          <div className="flex items-center gap-1.5">
                            {email.isScopeCreep && (
                              <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/40 bg-amber-500/15 px-2 py-0.5 text-[11px] font-semibold text-amber-300">
                                <ShieldAlert className="h-3 w-3" />
                                Scope Creep{" "}
                                {email.suggestedQuoteAmount
                                  ? `(+$${email.suggestedQuoteAmount})`
                                  : ""}
                              </span>
                            )}
                            <span
                              className={`rounded-full border px-2 py-0.5 text-[11px] font-medium capitalize ${sentimentBadge(
                                email.aiSentiment
                              )}`}
                            >
                              {email.aiSentiment}
                            </span>
                            <span className="text-[11px] text-slate-500">
                              {formatRelativeTime(email.receivedAt)}
                            </span>
                          </div>
                        </div>

                        <h4 className="mt-2 text-sm font-semibold text-slate-100 group-hover:text-indigo-300">
                          {email.subject}
                        </h4>
                        <p className="mt-1 text-xs leading-relaxed text-slate-400">
                          {email.aiSummary || email.snippet}
                        </p>

                        <div className="mt-3 flex items-center justify-between border-t border-slate-800/70 pt-2.5">
                          <span className="text-[11px] text-slate-400">
                            {email.tasks.length > 0
                              ? `✓ ${email.tasks.length} task(s) auto-extracted`
                              : "Ready for 1-click AI reply"}
                          </span>
                          <span className="text-xs font-medium text-indigo-400 group-hover:translate-x-0.5 transition">
                            Inspect & Draft Reply →
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Client Health & Overdue Column */}
                <div className="space-y-6">
                  {/* Client Health Radar */}
                  <div className="rounded-2xl border border-slate-800/90 bg-[#10131c] p-4">
                    <div className="mb-3 flex items-center justify-between">
                      <h3 className="flex items-center gap-1.5 text-sm font-semibold text-white">
                        <TrendingUp className="h-4 w-4 text-indigo-400" />
                        Client Health Radar
                      </h3>
                      <button
                        onClick={() => setActiveTab("clients")}
                        className="text-xs text-indigo-400 hover:text-indigo-300"
                      >
                        All Hubs
                      </button>
                    </div>
                    <div className="space-y-3">
                      {data.clients.map((client) => (
                        <div
                          key={client.id}
                          onClick={() => {
                            setSelectedClientId(client.id);
                            setActiveTab("clients");
                          }}
                          className="cursor-pointer rounded-xl border border-slate-800/70 bg-[#090b10] p-3 transition hover:border-slate-700"
                        >
                          <div className="flex items-center justify-between">
                            <span className="flex items-center gap-2 text-xs font-semibold text-white">
                              <span
                                className="h-2 w-2 rounded-full"
                                style={{ backgroundColor: client.avatarColor }}
                              />
                              {client.company}
                            </span>
                            <span className="text-xs font-bold text-slate-200">
                              {client.healthScore}%
                            </span>
                          </div>
                          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                            <div
                              className={`h-full rounded-full ${
                                client.healthScore < 65
                                  ? "bg-rose-500"
                                  : client.healthScore < 80
                                    ? "bg-amber-400"
                                    : "bg-emerald-400"
                              }`}
                              style={{ width: `${client.healthScore}%` }}
                            />
                          </div>
                          <div className="mt-1.5 flex items-center justify-between text-[11px] text-slate-500">
                            <span>${client.hourlyRate}/hr</span>
                            <span className="capitalize">{client.sentiment.replace("_", " ")}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Quick Overdue Alert */}
                  {data.invoices.some((i) => i.status === "overdue") && (
                    <div className="rounded-2xl border border-rose-500/30 bg-rose-500/5 p-4">
                      <h3 className="text-xs font-semibold uppercase tracking-wider text-rose-300">
                        Overdue Payment Alert
                      </h3>
                      {data.invoices
                        .filter((i) => i.status === "overdue")
                        .map((inv) => (
                          <div key={inv.id} className="mt-2.5">
                            <p className="text-sm font-semibold text-white">
                              {inv.client.company} — ${inv.amount.toLocaleString()}
                            </p>
                            <p className="text-xs text-slate-400">
                              {inv.invoiceNumber} • Due {formatShortDate(inv.dueDate)}
                            </p>
                            <button
                              onClick={() => {
                                setActiveTab("invoices");
                                handleChaseInvoice(inv.id, inv.invoiceNumber, inv.client.email);
                              }}
                              className="mt-3 w-full rounded-xl bg-rose-600/90 px-3 py-2 text-xs font-semibold text-white hover:bg-rose-500"
                            >
                              Draft Polite Payment Chase
                            </button>
                          </div>
                        ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* ================= SMART INBOX TAB ================= */}
          {activeTab === "inbox" && (
            <div className="mx-auto grid max-w-6xl grid-cols-1 gap-5 lg:grid-cols-12">
              {/* Thread List */}
              <div className="space-y-2.5 lg:col-span-5">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-semibold text-white">
                    AI-Prioritized Inbox ({filteredEmails.length})
                  </h2>
                </div>
                <div className="space-y-2">
                  {filteredEmails.map((email) => {
                    const active = email.id === selectedEmailId;
                    return (
                      <button
                        key={email.id}
                        onClick={() => setSelectedEmailId(email.id)}
                        className={`w-full rounded-2xl border p-3.5 text-left transition ${
                          active
                            ? "border-indigo-500/60 bg-[#141927]"
                            : "border-slate-800/80 bg-[#10131c] hover:border-slate-700"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="flex items-center gap-2 text-xs font-semibold text-white">
                            <span
                              className="h-2 w-2 rounded-full"
                              style={{ backgroundColor: email.client.avatarColor }}
                            />
                            {email.client.company}
                          </span>
                          <span className="text-[11px] text-slate-500">
                            {formatRelativeTime(email.receivedAt)}
                          </span>
                        </div>
                        <p className="mt-1.5 truncate text-sm font-medium text-slate-100">
                          {email.subject}
                        </p>
                        <p className="mt-1 line-clamp-2 text-xs text-slate-400">
                          {email.aiSummary || email.snippet}
                        </p>
                        <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                          <span
                            className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase ${priorityBadge(
                              email.aiPriority
                            )}`}
                          >
                            {email.aiPriority}
                          </span>
                          <span
                            className={`rounded-full border px-2 py-0.5 text-[10px] font-medium capitalize ${sentimentBadge(
                              email.aiSentiment
                            )}`}
                          >
                            {email.aiSentiment}
                          </span>
                          {email.isScopeCreep && (
                            <span className="rounded-full border border-amber-500/40 bg-amber-500/15 px-2 py-0.5 text-[10px] font-semibold text-amber-300">
                              Scope Creep
                            </span>
                          )}
                          {email.gmailDraftId && (
                            <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-medium text-emerald-300">
                              Draft Saved
                            </span>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Selected Thread + AI Panel */}
              <div className="lg:col-span-7">
                {selectedEmail ? (
                  <div className="space-y-4 rounded-2xl border border-slate-800/90 bg-[#10131c] p-5">
                    {/* Email Header */}
                    <div className="border-b border-slate-800 pb-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-2 text-xs font-semibold text-indigo-300">
                          <span
                            className="h-2.5 w-2.5 rounded-full"
                            style={{ backgroundColor: selectedEmail.client.avatarColor }}
                          />
                          {selectedEmail.client.company} • {selectedEmail.senderEmail}
                        </span>
                        <span className="text-xs text-slate-500">
                          {formatRelativeTime(selectedEmail.receivedAt)}
                        </span>
                      </div>
                      <h3 className="mt-2 text-lg font-bold text-white">
                        {selectedEmail.subject}
                      </h3>
                    </div>

                    {/* Scope Creep Guard Banner */}
                    {selectedEmail.isScopeCreep && (
                      <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-3.5">
                        <div className="flex items-center justify-between">
                          <span className="flex items-center gap-1.5 text-xs font-bold text-amber-300">
                            <ShieldAlert className="h-4 w-4" />
                            SOW Scope Creep Detected
                          </span>
                          {selectedEmail.suggestedQuoteAmount && (
                            <span className="rounded-lg bg-amber-500/20 px-2 py-0.5 text-xs font-bold text-amber-200">
                              Suggested Add-On: +${selectedEmail.suggestedQuoteAmount}
                            </span>
                          )}
                        </div>
                        <p className="mt-1.5 text-xs leading-relaxed text-amber-100/90">
                          {selectedEmail.scopeCreepReason}
                        </p>
                      </div>
                    )}

                    {/* AI Summary */}
                    {selectedEmail.aiSummary && (
                      <div className="rounded-xl border border-indigo-500/25 bg-indigo-500/5 p-3.5">
                        <span className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-indigo-300">
                          <Sparkles className="h-3.5 w-3.5" />
                          AI Executive Summary
                        </span>
                        <p className="mt-1 text-xs leading-relaxed text-slate-200">
                          {selectedEmail.aiSummary}
                        </p>
                      </div>
                    )}

                    {/* Original Message Body */}
                    <div className="rounded-xl border border-slate-800/80 bg-[#090b10] p-4">
                      <p className="whitespace-pre-wrap text-sm leading-relaxed text-slate-300">
                        {selectedEmail.body}
                      </p>
                    </div>

                    {/* Extracted Tasks */}
                    {selectedEmail.tasks.length > 0 && (
                      <div>
                        <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
                          Auto-Extracted Tasks ({selectedEmail.tasks.length})
                        </p>
                        <div className="space-y-1.5">
                          {selectedEmail.tasks.map((t) => (
                            <div
                              key={t.id}
                              className="flex items-center justify-between rounded-xl border border-slate-800 bg-[#090b10] px-3 py-2 text-xs"
                            >
                              <button
                                onClick={() =>
                                  handleToggleTaskStatus(
                                    t.id,
                                    t.status === "done" ? "todo" : "done"
                                  )
                                }
                                className="flex items-center gap-2 text-left"
                              >
                                {t.status === "done" ? (
                                  <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                                ) : (
                                  <Circle className="h-4 w-4 text-slate-500" />
                                )}
                                <span
                                  className={
                                    t.status === "done"
                                      ? "text-slate-500 line-through"
                                      : "text-slate-200"
                                  }
                                >
                                  {t.title}
                                </span>
                              </button>
                              <span className="text-[11px] text-slate-500">
                                {formatShortDate(t.dueDate)}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* AI Reply Composer */}
                    <div className="space-y-3 border-t border-slate-800 pt-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-white">
                          AI Context-Aware Reply Draft
                        </span>
                        <div className="flex flex-wrap gap-1.5">
                          <button
                            disabled={draftLoading}
                            onClick={() => handleRegenerateDraft(selectedEmail.id, "standard")}
                            className="rounded-lg border border-slate-700 bg-slate-800/80 px-2.5 py-1 text-[11px] font-medium text-slate-200 hover:bg-slate-700"
                          >
                            Standard Reply
                          </button>
                          <button
                            disabled={draftLoading}
                            onClick={() =>
                              handleRegenerateDraft(selectedEmail.id, "scope_pushback")
                            }
                            className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-2.5 py-1 text-[11px] font-medium text-amber-300 hover:bg-amber-500/20"
                          >
                            Scope Pushback + Quote
                          </button>
                        </div>
                      </div>

                      <textarea
                        rows={6}
                        value={draftText}
                        onChange={(e) => setDraftText(e.target.value)}
                        className="w-full rounded-xl border border-slate-800 bg-[#090b10] p-3.5 text-sm leading-relaxed text-slate-100 focus:border-indigo-500 focus:outline-none"
                      />

                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-[11px] text-slate-500">
                          Matched to tone: <em>{selectedEmail.client.brandTone}</em>
                        </span>
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => handleCopy(draftText)}
                            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 px-3 py-2 text-xs font-medium text-slate-200 hover:bg-slate-800"
                          >
                            {copied ? (
                              <Check className="h-3.5 w-3.5 text-emerald-400" />
                            ) : (
                              <Copy className="h-3.5 w-3.5" />
                            )}
                            {copied ? "Copied" : "Copy"}
                          </button>
                          <button
                            disabled={draftLoading}
                            onClick={() => handleSaveToGmailDraft(selectedEmail.id)}
                            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-500 disabled:opacity-50"
                          >
                            <Send className="h-3.5 w-3.5" />
                            {draftLoading ? "Saving..." : "Save to Gmail Drafts"}
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="flex h-64 items-center justify-center rounded-2xl border border-slate-800 bg-[#10131c] text-sm text-slate-500">
                    Select an email thread to inspect AI triage & draft a reply.
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ================= CLIENT HUBS TAB ================= */}
          {activeTab === "clients" && activeClient && (
            <div className="mx-auto max-w-6xl space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-800 bg-[#10131c] p-5">
                <div className="flex items-center gap-4">
                  <div
                    className="flex h-12 w-12 items-center justify-center rounded-2xl text-lg font-bold text-white shadow-lg"
                    style={{ backgroundColor: activeClient.avatarColor }}
                  >
                    {activeClient.company.slice(0, 2).toUpperCase()}
                  </div>
                  <div>
                    <h2 className="text-xl font-bold text-white">{activeClient.company}</h2>
                    <p className="text-xs text-slate-400">
                      {activeClient.name} • {activeClient.email} • ${activeClient.hourlyRate}/hr
                      {activeClient.retainerMonthly
                        ? ` • $${activeClient.retainerMonthly.toLocaleString()}/mo Retainer`
                        : " • Project-based"}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <a
                    href={`/portal/${activeClient.id}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-3 py-2 text-xs font-semibold text-emerald-200 transition hover:bg-emerald-500/25"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    Open Client Portal
                  </a>
                  <button
                    onClick={() => {
                      const url = `${window.location.origin}/portal/${activeClient.id}`;
                      navigator.clipboard.writeText(url);
                      showToast(`Copied shareable portal link for ${activeClient.company}!`);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 px-3 py-2 text-xs font-medium text-slate-300 hover:bg-slate-800"
                  >
                    <Copy className="h-3.5 w-3.5" />
                    Copy Link
                  </button>
                  <button
                    onClick={() => handleGenerateWeeklyUpdate(activeClient.id)}
                    disabled={weeklyLoading}
                    className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-500 disabled:opacity-50"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    {weeklyLoading ? "Generating..." : "Generate Friday Update"}
                  </button>
                  <button
                    onClick={() => setShowAddClient(true)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 px-3 py-2 text-xs font-medium text-slate-300 hover:bg-slate-800"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    New Client
                  </button>
                </div>
              </div>

              {/* Generated Friday Update Drawer */}
              {weeklyDraft && weeklyDraft.clientId === activeClient.id && (
                <div className="rounded-2xl border border-indigo-500/40 bg-indigo-500/10 p-5">
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-indigo-300">
                      <FileText className="h-4 w-4" />
                      Ready-to-Send Friday Progress Email
                    </span>
                    <button
                      onClick={() => handleCopy(weeklyDraft.text)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-500"
                    >
                      <Copy className="h-3.5 w-3.5" />
                      Copy Email
                    </button>
                  </div>
                  <textarea
                    rows={6}
                    value={weeklyDraft.text}
                    onChange={(e) => setWeeklyDraft({ ...weeklyDraft, text: e.target.value })}
                    className="mt-3 w-full rounded-xl border border-indigo-500/30 bg-[#090b10] p-3.5 text-sm text-slate-100 focus:outline-none"
                  />
                </div>
              )}

              {/* SOW Contract Vault & Health Profile */}
              <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                <div className="md:col-span-2">
                  <ContractVaultPanel
                    client={activeClient}
                    onUpdated={async (msg) => {
                      await fetchDashboard();
                      showToast(msg);
                    }}
                  />
                </div>
                <div className="rounded-2xl border border-slate-800 bg-[#10131c] p-5">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Health & Voice Profile
                  </h3>
                  <p className="mt-2 text-3xl font-bold text-white">
                    {activeClient.healthScore}%
                  </p>
                  <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-800">
                    <div
                      className={`h-full rounded-full ${
                        activeClient.healthScore < 65
                          ? "bg-rose-500"
                          : activeClient.healthScore < 80
                            ? "bg-amber-400"
                            : "bg-emerald-400"
                      }`}
                      style={{ width: `${activeClient.healthScore}%` }}
                    />
                  </div>
                  <p className="mt-3 text-xs text-slate-400">
                    Preferred tone: <span className="text-slate-200">{activeClient.brandTone}</span>
                  </p>
                  <p className="mt-2 text-xs text-slate-400">
                    Contracts in vault:{" "}
                    <span className="font-semibold text-white">
                      {activeClient.contracts?.length || 0}
                    </span>
                  </p>
                </div>
              </div>

              {/* Client Tasks & Emails */}
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                <div className="rounded-2xl border border-slate-800 bg-[#10131c] p-4">
                  <h3 className="mb-3 text-sm font-semibold text-white">
                    Client Deliverables & Tasks
                  </h3>
                  <div className="space-y-2">
                    {data.tasks
                      .filter((t) => t.clientId === activeClient.id)
                      .map((t) => (
                        <div
                          key={t.id}
                          className="flex items-center justify-between rounded-xl border border-slate-800 bg-[#090b10] p-3"
                        >
                          <button
                            onClick={() =>
                              handleToggleTaskStatus(t.id, t.status === "done" ? "todo" : "done")
                            }
                            className="flex items-center gap-2.5 text-left"
                          >
                            {t.status === "done" ? (
                              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                            ) : (
                              <Circle className="h-4 w-4 shrink-0 text-slate-500" />
                            )}
                            <div>
                              <p
                                className={`text-xs font-medium ${
                                  t.status === "done"
                                    ? "text-slate-500 line-through"
                                    : "text-slate-100"
                                }`}
                              >
                                {t.title}
                              </p>
                              <p className="text-[11px] text-slate-500">
                                Due {formatShortDate(t.dueDate)} • {t.estimatedHours ?? 1}h
                              </p>
                            </div>
                          </button>
                          {t.isOutOfScope && (
                            <span className="rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] font-semibold text-amber-300">
                              Out of SOW
                            </span>
                          )}
                        </div>
                      ))}
                  </div>
                </div>

                <div className="rounded-2xl border border-slate-800 bg-[#10131c] p-4">
                  <h3 className="mb-3 text-sm font-semibold text-white">Recent Gmail Threads</h3>
                  <div className="space-y-2">
                    {data.emails
                      .filter((e) => e.clientId === activeClient.id)
                      .map((e) => (
                        <div
                          key={e.id}
                          onClick={() => {
                            setSelectedEmailId(e.id);
                            setActiveTab("inbox");
                          }}
                          className="cursor-pointer rounded-xl border border-slate-800 bg-[#090b10] p-3 hover:border-indigo-500/40"
                        >
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-semibold text-white">{e.subject}</span>
                            <span className="text-[11px] text-slate-500">
                              {formatRelativeTime(e.receivedAt)}
                            </span>
                          </div>
                          <p className="mt-1 text-xs text-slate-400">
                            {e.aiSummary || e.snippet}
                          </p>
                        </div>
                      ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ================= MASTER TASKS TAB ================= */}
          {activeTab === "tasks" && (
            <div className="mx-auto max-w-5xl space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-xl font-bold text-white">Master Cross-Client Tasks</h2>
                  <p className="text-xs text-slate-400">
                    Auto-extracted from Gmail threads across all active clients.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <div className="flex flex-wrap gap-1.5">
                    {[
                      { id: "all", label: "All" },
                      { id: "todo", label: "To Do" },
                      { id: "in_progress", label: "In Progress" },
                      { id: "waiting_client", label: "Waiting on Client" },
                      { id: "done", label: "Done" },
                    ].map((f) => (
                      <button
                        key={f.id}
                        onClick={() => setTaskFilter(f.id)}
                        className={`rounded-xl px-3 py-1.5 text-xs font-medium transition ${
                          taskFilter === f.id
                            ? "bg-indigo-600 text-white"
                            : "border border-slate-800 bg-[#10131c] text-slate-400 hover:text-white"
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                  <button
                    onClick={() => setShowAddTask(true)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-indigo-500"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    New Task
                  </button>
                </div>
              </div>

              <div className="space-y-2.5">
                {filteredTasks.map((task) => (
                  <div
                    key={task.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-800/90 bg-[#10131c] p-4"
                  >
                    <div className="flex items-start gap-3">
                      <button
                        onClick={() =>
                          handleToggleTaskStatus(
                            task.id,
                            task.status === "done" ? "todo" : "done"
                          )
                        }
                        className="mt-0.5"
                      >
                        {task.status === "done" ? (
                          <CheckCircle2 className="h-5 w-5 text-emerald-400" />
                        ) : (
                          <Circle className="h-5 w-5 text-slate-500 hover:text-indigo-400" />
                        )}
                      </button>
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`text-sm font-semibold ${
                              task.status === "done"
                                ? "text-slate-500 line-through"
                                : "text-white"
                            }`}
                          >
                            {task.title}
                          </span>
                          {task.isOutOfScope && (
                            <span className="rounded-full border border-amber-500/40 bg-amber-500/15 px-2 py-0.5 text-[10px] font-semibold text-amber-300">
                              Out of Scope
                            </span>
                          )}
                        </div>
                        {task.description && (
                          <p className="mt-1 text-xs text-slate-400">{task.description}</p>
                        )}
                        <div className="mt-2 flex flex-wrap items-center gap-3 text-[11px] text-slate-500">
                          {task.client && (
                            <span className="flex items-center gap-1.5 font-medium text-slate-300">
                              <span
                                className="h-2 w-2 rounded-full"
                                style={{ backgroundColor: task.client.avatarColor }}
                              />
                              {task.client.company}
                            </span>
                          )}
                          <span className="flex items-center gap-1">
                            <Calendar className="h-3 w-3" />
                            {formatShortDate(task.dueDate)}
                          </span>
                          {task.estimatedHours && <span>~{task.estimatedHours} hrs</span>}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <span
                        className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase ${priorityBadge(
                          task.priority
                        )}`}
                      >
                        {task.priority}
                      </span>
                      <select
                        value={task.status}
                        onChange={(e) => handleToggleTaskStatus(task.id, e.target.value)}
                        className="rounded-lg border border-slate-700 bg-[#090b10] px-2.5 py-1 text-xs text-slate-200 focus:border-indigo-500 focus:outline-none"
                      >
                        <option value="todo">To Do</option>
                        <option value="in_progress">In Progress</option>
                        <option value="waiting_client">Waiting on Client</option>
                        <option value="done">Done</option>
                      </select>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ================= INVOICES TAB ================= */}
          {activeTab === "invoices" && (
            <div className="mx-auto max-w-5xl space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-xl font-bold text-white">Invoices &amp; Payment Chaser</h2>
                  <p className="text-xs text-slate-400">
                    Track every client invoice and send polite, AI-drafted Gmail reminders in one click.
                  </p>
                </div>
                <button
                  onClick={() => setShowAddInvoice(true)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-500"
                >
                  <Plus className="h-3.5 w-3.5" />
                  New Invoice
                </button>
              </div>

              {invoiceChaseDraft && (
                <div className="rounded-2xl border border-rose-500/40 bg-rose-500/10 p-5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-rose-200">
                      AI Payment Follow-Up Draft — {invoiceChaseDraft.invoiceNumber} (
                      {invoiceChaseDraft.clientEmail})
                    </span>
                    <button
                      onClick={() => handleCopy(invoiceChaseDraft.text)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-500"
                    >
                      <Copy className="h-3.5 w-3.5" />
                      Copy Reminder
                    </button>
                  </div>
                  <textarea
                    rows={5}
                    value={invoiceChaseDraft.text}
                    onChange={(e) =>
                      setInvoiceChaseDraft({ ...invoiceChaseDraft, text: e.target.value })
                    }
                    className="mt-3 w-full rounded-xl border border-rose-500/30 bg-[#090b10] p-3.5 text-sm text-slate-100 focus:outline-none"
                  />
                </div>
              )}

              <div className="space-y-3">
                {data.invoices.map((inv) => (
                  <div
                    key={inv.id}
                    className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-800/90 bg-[#10131c] p-4"
                  >
                    <div>
                      <div className="flex items-center gap-2.5">
                        <span
                          className="h-2.5 w-2.5 rounded-full"
                          style={{ backgroundColor: inv.client.avatarColor }}
                        />
                        <span className="text-sm font-bold text-white">{inv.client.company}</span>
                        <span className="text-xs text-slate-500">{inv.invoiceNumber}</span>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase ${
                            inv.status === "overdue"
                              ? "bg-rose-500/20 text-rose-300"
                              : inv.status === "paid"
                                ? "bg-emerald-500/20 text-emerald-300"
                                : "bg-indigo-500/20 text-indigo-300"
                          }`}
                        >
                          {inv.status}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-slate-400">{inv.description}</p>
                      <p className="mt-1 text-[11px] text-slate-500">
                        Due {formatShortDate(inv.dueDate)}
                        {inv.lastChasedAt && ` • Last chased ${formatRelativeTime(inv.lastChasedAt)}`}
                      </p>
                    </div>

                    <div className="flex items-center gap-3">
                      <span className="text-lg font-bold text-white">
                        ${inv.amount.toLocaleString()}
                      </span>
                      {inv.status !== "paid" && (
                        <>
                          <button
                            disabled={chasingInvoiceId === inv.id}
                            onClick={() =>
                              handleChaseInvoice(inv.id, inv.invoiceNumber, inv.client.email)
                            }
                            className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/40 bg-rose-500/15 px-3 py-1.5 text-xs font-semibold text-rose-200 hover:bg-rose-500/25"
                          >
                            <Sparkles className="h-3.5 w-3.5" />
                            {chasingInvoiceId === inv.id ? "Drafting..." : "AI Chase"}
                          </button>
                          <button
                            onClick={() => handleMarkInvoicePaid(inv.id)}
                            className="rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-3 py-1.5 text-xs font-semibold text-emerald-200 hover:bg-emerald-500/25"
                          >
                            Mark Paid
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
          {/* ================= PROFITABILITY TAB ================= */}
          {activeTab === "analytics" && (
            <ProfitabilityView data={data} onToast={showToast} />
          )}
        </main>
      </div>

      {/* Modals */}
      {showCopilot && <CopilotDrawer onClose={() => setShowCopilot(false)} />}
      {showSimulate && (
        <SimulateEmailModal
          clients={data.clients}
          onClose={() => setShowSimulate(false)}
          onSimulated={async (emailId) => {
            setShowSimulate(false);
            await fetchDashboard();
            setSelectedEmailId(emailId);
            setActiveTab("inbox");
            showToast("Incoming email analyzed — tasks extracted & reply drafted!");
          }}
        />
      )}

      {showSetup && (
        <SetupModal
          integrations={data.integrations}
          onClose={() => setShowSetup(false)}
          onResetDemo={handleResetDemo}
        />
      )}

      {showAddClient && (
        <AddClientModal
          onClose={() => setShowAddClient(false)}
          onCreated={async () => {
            await fetchDashboard();
            showToast("New Client Hub created!");
          }}
        />
      )}

      {showAddTask && (
        <AddTaskModal
          clients={data.clients}
          defaultClientId={activeTab === "clients" ? activeClient?.id : undefined}
          onClose={() => setShowAddTask(false)}
          onCreated={async () => {
            await fetchDashboard();
            showToast("New deliverable task added!");
          }}
        />
      )}

      {showAddInvoice && (
        <AddInvoiceModal
          clients={data.clients}
          onClose={() => setShowAddInvoice(false)}
          onCreated={async () => {
            await fetchDashboard();
            showToast("New invoice created & synced to client portal!");
          }}
        />
      )}

      {/* Toast */}
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-xl border border-indigo-500/40 bg-[#141927] px-4 py-3 text-xs font-medium text-indigo-100 shadow-2xl">
          <Sparkles className="h-4 w-4 text-indigo-400" />
          {toast}
        </div>
      )}
    </div>
  );
}

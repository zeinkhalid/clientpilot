"use client";

import { useState } from "react";
import { X, CheckCircle2, AlertCircle, RotateCcw, Mail, KeyRound } from "lucide-react";
import type { DashboardData } from "@/types/dashboard";

interface Props {
  integrations: DashboardData["integrations"];
  onClose: () => void;
  onResetDemo: () => Promise<void>;
}

export function SetupModal({ integrations, onClose, onResetDemo }: Props) {
  const [resetting, setResetting] = useState(false);

  async function handleReset() {
    setResetting(true);
    try {
      await onResetDemo();
      onClose();
    } finally {
      setResetting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <div className="w-full max-w-xl rounded-2xl border border-slate-800 bg-[#10131c] shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-800 px-6 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500/15 text-emerald-400">
              <KeyRound className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-white">
                Gmail & Gemini AI Setup
              </h2>
              <p className="text-xs text-slate-400">
                Works in Demo Mode right now. Add keys in <code className="text-indigo-300">.env</code> to go live.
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

        <div className="space-y-4 p-6">
          {/* Status Cards */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-slate-800 bg-[#090b10] p-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Gemini 4 Hydrogen
                </span>
                {integrations.geminiConfigured ? (
                  <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                ) : (
                  <AlertCircle className="h-4 w-4 text-amber-400" />
                )}
              </div>
              <p className="mt-1.5 text-sm font-medium text-white">
                {integrations.geminiConfigured ? "Live API Active" : "Smart Fallback Active"}
              </p>
              <p className="mt-1 text-xs text-slate-400">
                Set <code className="text-slate-300">GEMINI_API_KEY</code> in <code className="text-slate-300">.env</code> for real Gemini 4 AI triage.
              </p>
            </div>

            <div className="rounded-xl border border-slate-800 bg-[#090b10] p-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Gmail OAuth Sync
                </span>
                {integrations.gmailConnected ? (
                  <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                ) : (
                  <Mail className="h-4 w-4 text-indigo-400" />
                )}
              </div>
              <p className="mt-1.5 text-sm font-medium text-white">
                {integrations.gmailConnected
                  ? integrations.gmailEmail
                  : integrations.gmailOAuthConfigured
                    ? "Ready to Connect"
                    : "Demo Inbox Mode"}
              </p>
              <p className="mt-1 text-xs text-slate-400">
                Add Google OAuth credentials in <code className="text-slate-300">.env</code> to sync real Gmail threads & push drafts.
              </p>
            </div>
          </div>

          {/* Env Guide */}
          <div className="rounded-xl border border-slate-800 bg-[#090b10] p-4">
            <p className="text-xs font-semibold text-slate-300">
              How to enable Live Gmail + Gemini in <code className="text-indigo-300">clientpilot/.env</code>:
            </p>
            <pre className="mt-2 overflow-x-auto rounded-lg bg-black/50 p-3 text-xs text-slate-300">
{`GEMINI_API_KEY="your-google-ai-studio-key"
GOOGLE_CLIENT_ID="your-oauth-client-id.apps.googleusercontent.com"
GOOGLE_CLIENT_SECRET="your-oauth-client-secret"
GOOGLE_REDIRECT_URI="http://localhost:3000/api/gmail/callback"`}
            </pre>
            <p className="mt-2 text-xs text-slate-400">
              Then restart <code className="text-slate-300">npm run dev</code> and click <strong>Connect Gmail</strong> in the sidebar.
            </p>
          </div>

          {/* Actions */}
          <div className="flex items-center justify-between border-t border-slate-800 pt-4">
            <button
              type="button"
              onClick={handleReset}
              disabled={resetting}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-700 px-3.5 py-2 text-xs font-medium text-slate-300 hover:bg-slate-800 disabled:opacity-50"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              {resetting ? "Resetting..." : "Reset Demo Data"}
            </button>

            <div className="flex items-center gap-2">
              {integrations.gmailOAuthConfigured && !integrations.gmailConnected && (
                <a
                  href="/api/gmail/auth"
                  className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-500"
                >
                  <Mail className="h-3.5 w-3.5" />
                  Connect Live Gmail
                </a>
              )}
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-500"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

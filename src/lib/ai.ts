import { GoogleGenAI } from "@google/genai";

export interface AnalyzedEmailResult {
  summary: string;
  priority: "urgent" | "high" | "normal" | "low";
  sentiment: "frustrated" | "urgent" | "neutral" | "positive";
  isScopeCreep: boolean;
  scopeCreepReason: string | null;
  suggestedQuoteAmount: number | null;
  suggestedReply: string;
  extractedTasks: Array<{
    title: string;
    description: string;
    dueInDays: number | null;
    priority: "urgent" | "high" | "medium" | "low";
    estimatedHours: number;
    isOutOfScope: boolean;
  }>;
  usedLiveAI: boolean;
}

const MODEL_NAME = "gemini-4-hydrogen";

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;
  return new GoogleGenAI({ apiKey });
}

export function isGeminiConfigured(): boolean {
  return Boolean(process.env.GEMINI_API_KEY?.trim());
}

export async function analyzeClientEmail(params: {
  senderName: string;
  senderEmail: string;
  subject: string;
  body: string;
  clientSow: string;
  clientTone: string;
  hourlyRate: number;
}): Promise<AnalyzedEmailResult> {
  const ai = getGeminiClient();

  if (ai) {
    try {
      const prompt = `Analyze this incoming freelance client email against the client's Statement of Work (SOW).

Client Name: ${params.senderName} (${params.senderEmail})
Client Preferred Tone: ${params.clientTone}
Freelancer Hourly Rate: $${params.hourlyRate}/hr
Client SOW / Contract Scope:
"""
${params.clientSow}
"""

Incoming Email Subject: ${params.subject}
Incoming Email Body:
"""
${params.body}
"""

Return a strict JSON object analyzing urgency, sentiment, hidden deadlines, scope creep against the SOW, extracted actionable tasks, and a ready-to-send reply draft in the client's preferred tone (if out-of-scope, politely reference the SOW and propose an add-on quote).`;

      const interaction = await ai.interactions.create({
        model: MODEL_NAME,
        input: prompt,
        system_instruction:
          "You are ClientPilot, an expert AI chief-of-staff for multi-client freelancers. You protect the freelancer from missed deadlines, client churn, and unpaid scope creep while keeping client communication warm, concise, and executive-ready.",
        response_format: {
          type: "text",
          mime_type: "application/json",
          schema: {
            type: "object",
            properties: {
              summary: { type: "string" },
              priority: { type: "string", enum: ["urgent", "high", "normal", "low"] },
              sentiment: { type: "string", enum: ["frustrated", "urgent", "neutral", "positive"] },
              isScopeCreep: { type: "boolean" },
              scopeCreepReason: { type: ["string", "null"] },
              suggestedQuoteAmount: { type: ["number", "null"] },
              suggestedReply: { type: "string" },
              extractedTasks: {
                type: "array",
                items: {
                  type: "object",
                  properties: {
                    title: { type: "string" },
                    description: { type: "string" },
                    dueInDays: { type: ["number", "null"] },
                    priority: { type: "string", enum: ["urgent", "high", "medium", "low"] },
                    estimatedHours: { type: "number" },
                    isOutOfScope: { type: "boolean" },
                  },
                  required: ["title", "description", "priority", "estimatedHours", "isOutOfScope"],
                },
              },
            },
            required: [
              "summary",
              "priority",
              "sentiment",
              "isScopeCreep",
              "suggestedReply",
              "extractedTasks",
            ],
          },
        },
      });

      const text = interaction.output_text;
      if (text) {
        const parsed = JSON.parse(text) as Omit<AnalyzedEmailResult, "usedLiveAI">;
        return {
          ...parsed,
          scopeCreepReason: parsed.scopeCreepReason ?? null,
          suggestedQuoteAmount: parsed.suggestedQuoteAmount ?? null,
          extractedTasks: parsed.extractedTasks ?? [],
          usedLiveAI: true,
        };
      }
    } catch (err) {
      console.error("[ClientPilot AI] Gemini analyze failed, using heuristic fallback:", err);
    }
  }

  return fallbackAnalyzeEmail(params);
}

function fallbackAnalyzeEmail(params: {
  senderName: string;
  subject: string;
  body: string;
  clientSow: string;
  hourlyRate: number;
}): AnalyzedEmailResult {
  const combined = `${params.subject} ${params.body}`.toLowerCase();

  const isFrustrated =
    combined.includes("haven't heard") ||
    combined.includes("still not") ||
    combined.includes("disappointed") ||
    combined.includes("immediately") ||
    combined.includes("unacceptable") ||
    combined.includes("broken") ||
    combined.includes("demo in");

  const isUrgent =
    isFrustrated ||
    combined.includes("asap") ||
    combined.includes("urgent") ||
    combined.includes("today") ||
    combined.includes("tomorrow") ||
    combined.includes("deadline");

  const isScopeCreep =
    combined.includes("quick favor") ||
    combined.includes("also add") ||
    combined.includes("extra") ||
    combined.includes("redesign") ||
    combined.includes("new page") ||
    combined.includes("mobile app") ||
    combined.includes("animation") ||
    combined.includes("bonus");

  const estimatedHours = isScopeCreep ? 6 : isUrgent ? 2.5 : 2;
  const suggestedQuoteAmount = isScopeCreep ? Math.round(estimatedHours * params.hourlyRate) : null;

  const priority: AnalyzedEmailResult["priority"] = isFrustrated
    ? "urgent"
    : isUrgent || isScopeCreep
      ? "high"
      : "normal";

  const sentiment: AnalyzedEmailResult["sentiment"] = isFrustrated
    ? "frustrated"
    : isUrgent
      ? "urgent"
      : combined.includes("love") || combined.includes("great") || combined.includes("thanks")
        ? "positive"
        : "neutral";

  const scopeCreepReason = isScopeCreep
    ? `Request appears to extend beyond the agreed SOW ("${params.clientSow.slice(0, 110)}..."). Estimated ~${estimatedHours} extra billable hours.`
    : null;

  const firstName = params.senderName.split(" ")[0] || "there";

  const suggestedReply = isScopeCreep
    ? `Hi ${firstName},\n\nThanks for reaching out—this sounds like a great enhancement!\n\nSince these additions sit outside our current Statement of Work, I'd be happy to handle them as a quick add-on for $${suggestedQuoteAmount} (~${estimatedHours} hours) without delaying our core deliverables.\n\nWould you like me to send over the quick add-on approval so I can slot this into the schedule?\n\nBest,\nAlex`
    : isFrustrated
      ? `Hi ${firstName},\n\nThank you for flagging this—I'm prioritizing this right now and investigating the issue immediately.\n\nI'll send you a concrete status update within the next hour so you have full visibility.\n\nBest,\nAlex`
      : `Hi ${firstName},\n\nGot it—thanks for the update! I've logged this into my schedule and will keep you posted on progress.\n\nLet me know if there's anything else you need in the meantime.\n\nBest,\nAlex`;

  return {
    summary: isScopeCreep
      ? `Potential scope creep detected in "${params.subject}". Suggested add-on quote: $${suggestedQuoteAmount}.`
      : isFrustrated
        ? `Urgent client escalation in "${params.subject}". Immediate response recommended to protect retainer health.`
        : `Client update regarding "${params.subject}" with actionable follow-up extracted.`,
    priority,
    sentiment,
    isScopeCreep,
    scopeCreepReason,
    suggestedQuoteAmount,
    suggestedReply,
    extractedTasks: [
      {
        title: isScopeCreep
          ? `Send $${suggestedQuoteAmount} add-on quote for: ${params.subject}`
          : `Action item: ${params.subject}`,
        description: params.body.slice(0, 180),
        dueInDays: isUrgent ? 1 : 3,
        priority: priority === "normal" ? "medium" : priority,
        estimatedHours,
        isOutOfScope: isScopeCreep,
      },
    ],
    usedLiveAI: false,
  };
}

export async function generateClientReply(params: {
  clientName: string;
  company: string;
  brandTone: string;
  emailSubject: string;
  emailBody: string;
  clientSow: string;
  intent: "standard" | "scope_pushback" | "payment_chase" | "weekly_update";
  extraContext?: string;
}): Promise<{ draft: string; usedLiveAI: boolean }> {
  const ai = getGeminiClient();

  const intentInstructions: Record<typeof params.intent, string> = {
    standard: "Write a clear, helpful, reassuring reply addressing every point in the client's email.",
    scope_pushback:
      "Politely acknowledge the client's request, reference their SOW boundaries without sounding defensive, and propose a clear paid add-on quote.",
    payment_chase:
      "Write a polite, firm, executive payment reminder referencing the overdue invoice and asking if accounting needs anything to process it.",
    weekly_update:
      "Write a crisp, agency-grade Friday weekly progress report summarizing completed items, in-progress work, and any blockers.",
  };

  if (ai) {
    try {
      const interaction = await ai.interactions.create({
        model: MODEL_NAME,
        input: `Draft an email reply for a freelancer named Alex.
Client: ${params.clientName} (${params.company})
Tone: ${params.brandTone}
Intent: ${intentInstructions[params.intent]}
SOW Context: ${params.clientSow}
Original Subject: ${params.emailSubject}
Original Email: ${params.emailBody}
${params.extraContext ? `Additional Context: ${params.extraContext}` : ""}

Return ONLY the email body text (no subject line, no markdown fences).`,
        system_instruction:
          "You write concise, high-trust freelance client emails that sound human, confident, and agency-caliber.",
      });

      if (interaction.output_text?.trim()) {
        return { draft: interaction.output_text.trim(), usedLiveAI: true };
      }
    } catch (err) {
      console.error("[ClientPilot AI] Reply generation failed, using fallback:", err);
    }
  }

  const firstName = params.clientName.split(" ")[0] || "there";
  if (params.intent === "scope_pushback") {
    return {
      draft: `Hi ${firstName},\n\nThanks for sharing these ideas—they'll be a great addition for ${params.company}!\n\nTo keep our current milestone on track, these extra items fall outside our original SOW. I can easily scope them as a fast Phase 2 add-on (${params.extraContext || "estimated 6–8 hours"}) once we wrap the current deliverables.\n\nWant me to send over the quick add-on breakdown for sign-off?\n\nBest,\nAlex`,
      usedLiveAI: false,
    };
  }
  if (params.intent === "payment_chase") {
    return {
      draft: `Hi ${firstName},\n\nHope your week is going well! I'm following up on the open invoice for ${params.company} (${params.extraContext || "now past due"}).\n\nCould you let me know if your accounting team needs a resent copy or any extra details to get this cleared?\n\nThanks so much,\nAlex`,
      usedLiveAI: false,
    };
  }
  if (params.intent === "weekly_update") {
    return {
      draft: `Hi ${firstName},\n\nHere's your quick Friday progress digest for ${params.company}:\n\n${params.extraContext || "• Completed priority deliverables\n• Next week's sprint is queued and on schedule"}\n\nLet me know if you'd like to adjust any priorities for Monday!\n\nBest,\nAlex`,
      usedLiveAI: false,
    };
  }

  return {
    draft: `Hi ${firstName},\n\nThanks for your email regarding "${params.emailSubject}". I've reviewed everything and prioritized the next steps on my end.\n\nI'll follow up with an update shortly—let me know if anything else comes up.\n\nBest,\nAlex`,
    usedLiveAI: false,
  };
}

export interface ContractRedFlag {
  clause: string;
  risk: "high" | "medium";
  advice: string;
}

export interface AnalyzedContractResult {
  sowSummary: string;
  includedDeliverables: string[];
  excludedItems: string[];
  revisionLimit: string | null;
  paymentTerms: string | null;
  redFlags: ContractRedFlag[];
  usedLiveAI: boolean;
}

export async function analyzeContractDocument(params: {
  clientCompany: string;
  fileName: string;
  mimeType: string;
  extractedText: string;
  pdfBase64?: string;
}): Promise<AnalyzedContractResult> {
  const ai = getGeminiClient();

  if (ai) {
    try {
      const instructionPrompt = `Analyze this Statement of Work (SOW) or freelance contract for client "${params.clientCompany}" (file: ${params.fileName}).

Extract:
1. sowSummary: A crisp 2-3 sentence summary of exact scope boundaries to use for automatic scope-creep detection on future emails.
2. includedDeliverables: Array of concrete deliverables explicitly included (max 8 short bullet strings).
3. excludedItems: Array of items explicitly excluded or out of scope (max 8 short bullet strings).
4. revisionLimit: Exact revision limit if stated (e.g., "2 rounds of revisions"), or null.
5. paymentTerms: Payment schedule/terms if stated (e.g., "50% upfront, 50% Net-14"), or null.
6. redFlags: Array of freelancer-risky clauses (e.g. unlimited revisions, Net-60/Net-90 payment terms, IP transfer before full payment, unpaid spec work, broad non-compete) with { clause, risk: "high" | "medium", advice }.

Return strict JSON matching the schema.`;

      const inputPayload =
        params.pdfBase64
          ? [
              {
                type: "document" as const,
                mime_type: "application/pdf",
                data: params.pdfBase64,
              },
              {
                type: "text" as const,
                text: instructionPrompt,
              },
            ]
          : `${instructionPrompt}\n\nContract Text:\n"""\n${params.extractedText.slice(0, 24000)}\n"""`;

      const interaction = await ai.interactions.create({
        model: MODEL_NAME,
        input: inputPayload,
        system_instruction:
          "You are ClientPilot's legal-savvy freelance contract analyst. You protect freelancers by extracting crystal-clear scope boundaries and flagging predatory clauses in plain English.",
        response_format: {
          type: "text",
          mime_type: "application/json",
          schema: {
            type: "object",
            properties: {
              sowSummary: { type: "string" },
              includedDeliverables: { type: "array", items: { type: "string" } },
              excludedItems: { type: "array", items: { type: "string" } },
              revisionLimit: { type: ["string", "null"] },
              paymentTerms: { type: ["string", "null"] },
              redFlags: {
                type: "array",
                items: {
                  type: "object",
                  properties: {
                    clause: { type: "string" },
                    risk: { type: "string", enum: ["high", "medium"] },
                    advice: { type: "string" },
                  },
                  required: ["clause", "risk", "advice"],
                },
              },
            },
            required: [
              "sowSummary",
              "includedDeliverables",
              "excludedItems",
              "redFlags",
            ],
          },
        },
      });

      if (interaction.output_text) {
        const parsed = JSON.parse(interaction.output_text) as Omit<
          AnalyzedContractResult,
          "usedLiveAI"
        >;
        return {
          sowSummary: parsed.sowSummary,
          includedDeliverables: parsed.includedDeliverables ?? [],
          excludedItems: parsed.excludedItems ?? [],
          revisionLimit: parsed.revisionLimit ?? null,
          paymentTerms: parsed.paymentTerms ?? null,
          redFlags: parsed.redFlags ?? [],
          usedLiveAI: true,
        };
      }
    } catch (err) {
      console.error("[ClientPilot AI] Contract analysis failed, using fallback:", err);
    }
  }

  return fallbackAnalyzeContract(params.extractedText, params.fileName, params.clientCompany);
}

function fallbackAnalyzeContract(
  text: string,
  fileName: string,
  company: string
): AnalyzedContractResult {
  const clean = text.trim();
  const lower = clean.toLowerCase();
  const lines = clean
    .split(/\r?\n/)
    .map((l) => l.replace(/^[-*•\d.)\s]+/, "").trim())
    .filter((l) => l.length > 6);

  const includedDeliverables: string[] = [];
  const excludedItems: string[] = [];
  let mode: "none" | "inc" | "exc" = "none";

  for (const rawLine of clean.split(/\r?\n/)) {
    const l = rawLine.trim();
    const ll = l.toLowerCase();
    if (ll.includes("deliverable") || ll.includes("included") || ll.includes("in scope")) {
      mode = "inc";
      continue;
    }
    if (ll.includes("exclud") || ll.includes("out of scope") || ll.includes("not included")) {
      mode = "exc";
      continue;
    }
    if (ll.includes("payment") || ll.includes("revision") || ll.includes("ownership") || ll.includes("termination")) {
      mode = "none";
      continue;
    }
    const item = l.replace(/^[-*•\d.)\s]+/, "").trim();
    if (item.length > 4) {
      if (mode === "inc" && includedDeliverables.length < 6) includedDeliverables.push(item);
      if (mode === "exc" && excludedItems.length < 6) excludedItems.push(item);
    }
  }

  if (includedDeliverables.length === 0 && lines.length > 0) {
    includedDeliverables.push(...lines.slice(0, 3));
  }
  if (excludedItems.length === 0) {
    excludedItems.push("Any deliverables or extra pages not explicitly listed in this SOW");
  }

  // Detect revision limit
  const revMatch = clean.match(/(\d+\s*(?:rounds?|revisions?)|unlimited\s+revisions?)/i);
  const revisionLimit = revMatch ? revMatch[0] : null;

  // Detect payment terms
  const payMatch = clean.match(
    /(50%\s*upfront[^.\n]*|net[-\s]?\d+[^.\n]*|monthly\s+retainer[^.\n]*)/i
  );
  const paymentTerms = payMatch ? payMatch[0].trim() : null;

  // Detect red flags
  const redFlags: ContractRedFlag[] = [];
  if (lower.includes("unlimited revision")) {
    redFlags.push({
      clause: "Unlimited revisions clause detected",
      risk: "high",
      advice: "Cap revisions at 2–3 rounds per milestone and bill extra rounds at your hourly rate.",
    });
  }
  if (/net[-\s]?(60|90|120)/i.test(clean)) {
    redFlags.push({
      clause: "Extended payment window (Net-60 / Net-90)",
      risk: "high",
      advice: "Counter with Net-14 or Net-30 plus a 50% upfront deposit to protect cash flow.",
    });
  }
  if (lower.includes("all intellectual property") && !lower.includes("upon full payment")) {
    redFlags.push({
      clause: "IP transfer without 'upon full payment' protection",
      risk: "high",
      advice: "Add 'upon receipt of full and final payment' so you retain IP leverage until paid.",
    });
  }
  if (lower.includes("non-compete") || lower.includes("exclusiv")) {
    redFlags.push({
      clause: "Exclusivity or non-compete restriction",
      risk: "medium",
      advice: "Narrow exclusivity to direct competitors only, or charge a 25–40% exclusivity premium.",
    });
  }

  const sowSummary =
    clean.length > 30
      ? `SOW (${fileName}) for ${company}: Covers ${includedDeliverables
          .slice(0, 3)
          .join("; ")}. Excludes: ${excludedItems.slice(0, 2).join("; ")}.${
          revisionLimit ? ` Revisions: ${revisionLimit}.` : ""
        }`
      : `Uploaded contract ${fileName} for ${company}. Add GEMINI_API_KEY in .env to run full multimodal PDF extraction.`;

  return {
    sowSummary,
    includedDeliverables,
    excludedItems,
    revisionLimit,
    paymentTerms,
    redFlags,
    usedLiveAI: false,
  };
}

export interface WorkspaceSnapshot {
  clients: Array<{
    name: string;
    company: string;
    email: string;
    hourlyRate: number;
    retainerMonthly: number | null;
    healthScore: number;
    sentiment: string;
    sowSummary: string;
    contractsCount: number;
  }>;
  emails: Array<{
    company: string;
    senderName: string;
    subject: string;
    aiSummary: string | null;
    aiPriority: string;
    aiSentiment: string;
    isScopeCreep: boolean;
    suggestedQuoteAmount: number | null;
    isWaitingOnClient: boolean;
    isRead: boolean;
  }>;
  tasks: Array<{
    company: string;
    title: string;
    status: string;
    priority: string;
    dueDate: string | null;
    estimatedHours: number | null;
    isOutOfScope: boolean;
  }>;
  invoices: Array<{
    company: string;
    invoiceNumber: string;
    amount: number;
    status: string;
    dueDate: string;
  }>;
}

export async function askInboxCopilot(params: {
  question: string;
  history: Array<{ role: "user" | "assistant"; content: string }>;
  snapshot: WorkspaceSnapshot;
}): Promise<{ answer: string; usedLiveAI: boolean }> {
  const ai = getGeminiClient();

  if (ai) {
    try {
      const historyText = params.history
        .slice(-6)
        .map((m) => `${m.role === "user" ? "Freelancer" : "ClientPilot"}: ${m.content}`)
        .join("\n");

      const interaction = await ai.interactions.create({
        model: MODEL_NAME,
        input: `Live Freelancer Workspace Data (from Gmail & SQLite):
${JSON.stringify(params.snapshot, null, 2)}

${historyText ? `Recent Conversation:\n${historyText}\n` : ""}
Freelancer's Question: ${params.question}`,
        system_instruction:
          "You are ClientPilot Copilot, an executive chief-of-staff for a multi-client freelancer. Answer concisely using ONLY the live workspace data provided. Cite exact client names, dollar amounts, invoice numbers, and deadlines. Use crisp bullet points.",
      });

      if (interaction.output_text?.trim()) {
        return { answer: interaction.output_text.trim(), usedLiveAI: true };
      }
    } catch (err) {
      console.error("[ClientPilot AI] Copilot chat failed, using data-grounded fallback:", err);
    }
  }

  return {
    answer: fallbackCopilotAnswer(params.question, params.snapshot),
    usedLiveAI: false,
  };
}

function fallbackCopilotAnswer(question: string, snap: WorkspaceSnapshot): string {
  const q = question.toLowerCase();

  // 1. Money / Invoices / Overdue
  if (
    q.includes("money") ||
    q.includes("owed") ||
    q.includes("invoice") ||
    q.includes("overdue") ||
    q.includes("paid") ||
    q.includes("revenue") ||
    q.includes("cash")
  ) {
    const overdue = snap.invoices.filter((i) => i.status === "overdue");
    const sent = snap.invoices.filter((i) => i.status === "sent");
    const paid = snap.invoices.filter((i) => i.status === "paid");
    const overdueTotal = overdue.reduce((s, i) => s + i.amount, 0);
    const pendingTotal = sent.reduce((s, i) => s + i.amount, 0);
    const paidTotal = paid.reduce((s, i) => s + i.amount, 0);

    const lines = [
      `Here is your live cashflow snapshot across ${snap.invoices.length} invoices:`,
      `• Overdue right now: $${overdueTotal.toLocaleString()} (${overdue.length} invoice${overdue.length === 1 ? "" : "s"})`,
      ...overdue.map(
        (i) => `  → ${i.company} (${i.invoiceNumber}): $${i.amount.toLocaleString()} — chase this first!`
      ),
      `• Pending / Sent: $${pendingTotal.toLocaleString()} (${sent.map((i) => `${i.company} $${i.amount.toLocaleString()}`).join(", ") || "none"})`,
      `• Collected this month: $${paidTotal.toLocaleString()}`,
    ];
    return lines.join("\n");
  }

  // 2. Scope Creep / SOW / Contracts
  if (q.includes("scope") || q.includes("sow") || q.includes("contract") || q.includes("extra")) {
    const creepEmails = snap.emails.filter((e) => e.isScopeCreep);
    const protectedTotal = creepEmails.reduce((s, e) => s + (e.suggestedQuoteAmount || 0), 0);
    if (creepEmails.length === 0) {
      return "Good news — no active scope-creep requests are flagged in your inbox right now. Upload a client's SOW in Client Hubs to tighten automatic protection.";
    }
    return [
      `I found ${creepEmails.length} out-of-scope request(s) worth +$${protectedTotal.toLocaleString()} in protected revenue:`,
      ...creepEmails.map(
        (e) =>
          `• ${e.company} ("${e.subject}"): ${e.aiSummary || "Flagged outside SOW"}${
            e.suggestedQuoteAmount ? ` — Suggested add-on quote: +$${e.suggestedQuoteAmount}` : ""
          }`
      ),
      `Tip: Open Smart Inbox and click "Scope Pushback + Quote" to push a polite add-on quote straight to Gmail Drafts.`,
    ].join("\n");
  }

  // 3. Waiting on client / ghosted
  if (q.includes("waiting") || q.includes("ghost") || q.includes("follow up") || q.includes("check-in")) {
    const waitingTasks = snap.tasks.filter((t) => t.status === "waiting_client");
    const waitingEmails = snap.emails.filter((e) => e.isWaitingOnClient);
    return [
      `You are currently waiting on ${Math.max(waitingTasks.length, waitingEmails.length)} client response(s):`,
      ...waitingEmails.map((e) => `• ${e.company} (${e.senderName}): "${e.subject}"`),
      ...waitingTasks.map((t) => `• Task blocked: ${t.title} (${t.company})`),
      `Suggestion: Send a short 2-line bump email asking for a quick Option A vs. Option B sign-off so you can close out the deliverable.`,
    ].join("\n");
  }

  // 4. Priority / What to do first / Urgent / Today
  const urgentEmails = snap.emails.filter(
    (e) => e.aiPriority === "urgent" || e.aiSentiment === "frustrated"
  );
  const openTasks = snap.tasks.filter((t) => t.status !== "done");
  const totalHours = openTasks.reduce((s, t) => s + (t.estimatedHours || 0), 0);
  const lowestHealth = [...snap.clients].sort((a, b) => a.healthScore - b.healthScore)[0];

  return [
    `Here's your recommended priority order right now:`,
    ...(urgentEmails.length
      ? urgentEmails.map(
          (e) =>
            `1. [URGENT] Reply to ${e.company} (${e.senderName}) — "${e.subject}" (${e.aiSentiment} sentiment).`
        )
      : [`1. No critical escalations right now — focus on your highest-priority deliverables.`]),
    `2. Open workload: ${openTasks.length} active tasks (~${Math.round(totalHours * 10) / 10} hrs) across ${snap.clients.length} clients.`,
    lowestHealth
      ? `3. Client to watch: ${lowestHealth.company} has the lowest health score (${lowestHealth.healthScore}%).`
      : "",
    `Ask me about "overdue invoices", "scope creep", or "waiting on clients" for a deeper breakdown!`,
  ]
    .filter(Boolean)
    .join("\n");
}

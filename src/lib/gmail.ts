import { google } from "googleapis";
import { prisma } from "./prisma";
import { analyzeClientEmail } from "./ai";

const SCOPES = [
  "https://www.googleapis.com/auth/gmail.readonly",
  "https://www.googleapis.com/auth/gmail.compose",
  "https://www.googleapis.com/auth/userinfo.email",
];

export function isGmailConfigured(): boolean {
  return Boolean(
    process.env.GOOGLE_CLIENT_ID?.trim() && process.env.GOOGLE_CLIENT_SECRET?.trim()
  );
}

export function createOAuthClient() {
  return new google.auth.OAuth2(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET,
    process.env.GOOGLE_REDIRECT_URI || "http://localhost:3000/api/gmail/callback"
  );
}

export function getGmailAuthUrl(): string {
  const oauth2Client = createOAuthClient();
  return oauth2Client.generateAuthUrl({
    access_type: "offline",
    prompt: "consent",
    scope: SCOPES,
  });
}

export async function handleGmailCallback(code: string) {
  const oauth2Client = createOAuthClient();
  const { tokens } = await oauth2Client.getToken(code);
  oauth2Client.setCredentials(tokens);

  const oauth2 = google.oauth2({ version: "v2", auth: oauth2Client });
  const userInfo = await oauth2.userinfo.get();
  const email = userInfo.data.email || "connected@gmail.com";

  await prisma.gmailAccount.upsert({
    where: { email },
    update: {
      accessToken: tokens.access_token ?? undefined,
      refreshToken: tokens.refresh_token ?? undefined,
      expiresAt: tokens.expiry_date ? new Date(tokens.expiry_date) : undefined,
      isConnected: true,
    },
    create: {
      email,
      accessToken: tokens.access_token ?? null,
      refreshToken: tokens.refresh_token ?? null,
      expiresAt: tokens.expiry_date ? new Date(tokens.expiry_date) : null,
      isConnected: true,
    },
  });

  return { email };
}

function decodeBase64Url(input: string): string {
  const base64 = input.replace(/-/g, "+").replace(/_/g, "/");
  return Buffer.from(base64, "base64").toString("utf-8");
}

function extractBodyFromPayload(payload: {
  body?: { data?: string | null };
  parts?: Array<{ mimeType?: string | null; body?: { data?: string | null } }>;
}): string {
  if (payload.body?.data) {
    return decodeBase64Url(payload.body.data);
  }
  if (payload.parts) {
    const plain = payload.parts.find((p) => p.mimeType === "text/plain" && p.body?.data);
    if (plain?.body?.data) return decodeBase64Url(plain.body.data);
    const html = payload.parts.find((p) => p.mimeType === "text/html" && p.body?.data);
    if (html?.body?.data) {
      return decodeBase64Url(html.body.data).replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
    }
  }
  return "";
}

function parseFromHeader(fromHeader: string): { name: string; email: string; domain: string } {
  const match = fromHeader.match(/^(?:"?([^"<]+)"?\s*)?<?([^<>@\s]+@[^<>@\s]+)>?$/);
  const email = (match?.[2] || fromHeader).trim().toLowerCase();
  const name = (match?.[1] || email.split("@")[0]).trim();
  const domain = email.split("@")[1] || "unknown.com";
  return { name, email, domain };
}

const PALETTE = ["#6366f1", "#f59e0b", "#10b981", "#ef4444", "#8b5cf6", "#06b6d4", "#ec4899"];

export async function syncGmailMessages(maxResults = 10) {
  const account = await prisma.gmailAccount.findFirst({
    where: { isConnected: true },
  });

  if (!account || !account.accessToken) {
    return { synced: 0, mode: "demo", message: "No live Gmail account connected." };
  }

  const oauth2Client = createOAuthClient();
  oauth2Client.setCredentials({
    access_token: account.accessToken,
    refresh_token: account.refreshToken ?? undefined,
  });

  const gmail = google.gmail({ version: "v1", auth: oauth2Client });
  const listRes = await gmail.users.messages.list({
    userId: "me",
    q: "in:inbox -category:promotions -category:social",
    maxResults,
  });

  const messageRefs = listRes.data.messages || [];
  let syncedCount = 0;

  for (const ref of messageRefs) {
    if (!ref.id) continue;
    const exists = await prisma.emailMessage.findUnique({ where: { gmailId: ref.id } });
    if (exists) continue;

    const msg = await gmail.users.messages.get({
      userId: "me",
      id: ref.id,
      format: "full",
    });

    const headers = msg.data.payload?.headers || [];
    const getHeader = (name: string) =>
      headers.find((h) => h.name?.toLowerCase() === name.toLowerCase())?.value || "";

    const fromRaw = getHeader("From");
    const subject = getHeader("Subject") || "(No subject)";
    const dateHeader = getHeader("Date");
    const parsedFrom = parseFromHeader(fromRaw);

    if (parsedFrom.email === account.email.toLowerCase()) continue;

    // Find or auto-create Client Hub
    let client = await prisma.client.findFirst({
      where: {
        OR: [{ email: parsedFrom.email }, { domain: parsedFrom.domain }],
      },
    });

    if (!client) {
      const companyGuess = parsedFrom.domain.split(".")[0];
      const formattedCompany =
        companyGuess.charAt(0).toUpperCase() + companyGuess.slice(1);
      client = await prisma.client.create({
        data: {
          name: parsedFrom.name,
          company: formattedCompany,
          email: parsedFrom.email,
          domain: parsedFrom.domain,
          avatarColor: PALETTE[Math.floor(Math.random() * PALETTE.length)],
          sowSummary: "Auto-discovered from Gmail. Add your SOW summary to enable precision scope-creep detection.",
          healthScore: 85,
          sentiment: "neutral",
        },
      });
    }

    const body = extractBodyFromPayload(msg.data.payload || {}) || msg.data.snippet || "";

    const analysis = await analyzeClientEmail({
      senderName: parsedFrom.name,
      senderEmail: parsedFrom.email,
      subject,
      body,
      clientSow: client.sowSummary,
      clientTone: client.brandTone,
      hourlyRate: client.hourlyRate,
    });

    const createdEmail = await prisma.emailMessage.create({
      data: {
        gmailId: ref.id,
        threadId: msg.data.threadId || null,
        clientId: client.id,
        senderName: parsedFrom.name,
        senderEmail: parsedFrom.email,
        subject,
        snippet: msg.data.snippet || body.slice(0, 140),
        body,
        receivedAt: dateHeader ? new Date(dateHeader) : new Date(),
        aiSummary: analysis.summary,
        aiPriority: analysis.priority,
        aiSentiment: analysis.sentiment,
        isScopeCreep: analysis.isScopeCreep,
        scopeCreepReason: analysis.scopeCreepReason,
        suggestedQuoteAmount: analysis.suggestedQuoteAmount,
        suggestedReply: analysis.suggestedReply,
        isSimulated: false,
      },
    });

    for (const t of analysis.extractedTasks) {
      await prisma.task.create({
        data: {
          clientId: client.id,
          emailId: createdEmail.id,
          title: t.title,
          description: t.description,
          dueDate: t.dueInDays
            ? new Date(Date.now() + t.dueInDays * 24 * 60 * 60 * 1000)
            : null,
          priority: t.priority,
          estimatedHours: t.estimatedHours,
          isOutOfScope: t.isOutOfScope,
        },
      });
    }

    syncedCount++;
  }

  await prisma.gmailAccount.update({
    where: { id: account.id },
    data: { lastSyncAt: new Date() },
  });

  return { synced: syncedCount, mode: "live", message: `Synced ${syncedCount} new Gmail messages.` };
}

export async function createGmailDraft(params: {
  to: string;
  subject: string;
  body: string;
  threadId?: string | null;
}) {
  const account = await prisma.gmailAccount.findFirst({
    where: { isConnected: true },
  });

  if (!account || !account.accessToken) {
    return { pushedToGmail: false, draftId: `demo-draft-${Date.now()}` };
  }

  const oauth2Client = createOAuthClient();
  oauth2Client.setCredentials({
    access_token: account.accessToken,
    refresh_token: account.refreshToken ?? undefined,
  });

  const gmail = google.gmail({ version: "v1", auth: oauth2Client });
  const rawMessage = [
    `To: ${params.to}`,
    `Subject: Re: ${params.subject.replace(/^Re:\s*/i, "")}`,
    "Content-Type: text/plain; charset=utf-8",
    "",
    params.body,
  ].join("\r\n");

  const encodedMessage = Buffer.from(rawMessage)
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");

  const draft = await gmail.users.drafts.create({
    userId: "me",
    requestBody: {
      message: {
        raw: encodedMessage,
        threadId: params.threadId || undefined,
      },
    },
  });

  return { pushedToGmail: true, draftId: draft.data.id || null };
}

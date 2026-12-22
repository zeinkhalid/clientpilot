# ClientPilot — AI Gmail Command Center for Multi-Client Freelancers

**ClientPilot** turns a chaotic multi-client Gmail inbox into an automated Freelancer Operating System powered by **Gemini 4 Hydrogen** (`@google/genai`), **Gmail API OAuth**, **Next.js (App Router)**, **Tailwind CSS v4**, and **Prisma + SQLite**.

## Core Features
- **AI Morning Command Center**: Prioritizes urgent/frustrated client emails, flags scope creep with suggested add-on quotes, tracks overdue invoices, and warns of weekly workload overload.
- **Smart Inbox & 1-Click Gmail Drafter**: Auto-summarizes client threads, extracts actionable tasks with deadlines, and drafts tone-matched replies (*Standard* or *Polite Scope Pushback + Quote*) saved directly to **Gmail Drafts**.
- **SOW Contract Vault & AI Red-Flag Scanner**: Upload real `.pdf`, `.docx`, `.txt`, or `.md` client contracts to extract in-scope deliverables, explicit exclusions, revision limits, payment terms, and predatory contract red flags (Net-60, unlimited revisions, IP traps) with counter-negotiation advice.
- **AI Inbox Copilot**: Slide-over Chief-of-Staff chat with live visibility across every client, email, SOW contract, task, and invoice.
- **Profitability & "Real Hourly Rate" Truth Engine**: Ranks clients (A/B/C tier) by true effective hourly rate after inbox overhead and scope drag, with 1-click **+20% Rate-Increase Email** drafting.
- **Live Incoming Email Simulator & Demo Mode**: Works out of the box with a realistic 5-client Tuesday morning scenario — zero external setup required to test or demo.

## Quick Start (Local)
```bash
npm install
npx prisma db push
npm run db:seed
npm run dev
```
Open **http://localhost:3000**.

## Connecting Live Gemini AI & Real Gmail OAuth
Copy `.env.example` to `.env` and add your credentials:
```env
DATABASE_URL="file:./dev.db"
GEMINI_API_KEY="your-google-ai-studio-key"
GOOGLE_CLIENT_ID="your-oauth-client-id.apps.googleusercontent.com"
GOOGLE_CLIENT_SECRET="your-oauth-client-secret"
GOOGLE_REDIRECT_URI="http://localhost:3000/api/gmail/callback"
```
Restart `npm run dev` and click **Connect Gmail** in the sidebar.

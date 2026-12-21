import { prisma } from "./prisma";

export async function seedDemoData(forceReset = false) {
  const existingClients = await prisma.client.count();
  if (existingClients > 0 && !forceReset) {
    return { seeded: false, message: "Database already populated" };
  }

  if (forceReset) {
    await prisma.task.deleteMany();
    await prisma.emailMessage.deleteMany();
    await prisma.invoice.deleteMany();
    await prisma.client.deleteMany();
  }

  const now = new Date();
  const hoursAgo = (h: number) => new Date(now.getTime() - h * 60 * 60 * 1000);
  const daysFromNow = (d: number) => new Date(now.getTime() + d * 24 * 60 * 60 * 1000);
  const daysAgo = (d: number) => new Date(now.getTime() - d * 24 * 60 * 60 * 1000);

  // 1. NovaTech SaaS (Hidden deadline in thread)
  const novatech = await prisma.client.create({
    data: {
      name: "Elena Vance",
      company: "NovaTech SaaS",
      email: "elena@novatech.io",
      domain: "novatech.io",
      avatarColor: "#6366f1",
      hourlyRate: 85,
      currency: "USD",
      retainerMonthly: 3200,
      sowSummary:
        "Monthly product design & pitch deck support (up to 35 hrs/mo). Includes 1 investor deck refresh per quarter, Figma UI components, and 2 rounds of revisions per deliverable. Excludes custom motion video and Webflow engineering.",
      brandTone: "Executive, crisp, data-driven",
      healthScore: 88,
      sentiment: "neutral",
      status: "active",
    },
  });

  // 2. Kape & Co. Roasters (Scope Creep Alert!)
  const kapeco = await prisma.client.create({
    data: {
      name: "Marco Reyes",
      company: "Kape & Co. Roasters",
      email: "marco@kapeco.ph",
      domain: "kapeco.ph",
      avatarColor: "#f59e0b",
      hourlyRate: 60,
      currency: "USD",
      retainerMonthly: 1800,
      sowSummary:
        "SOW Section 3.2: Design & build 1 Shopify homepage redesign + 1 product template. Maximum 2 revision rounds. Excludes loyalty portal, wholesale B2B pages, and extra landing page sections beyond the agreed wireframe.",
      brandTone: "Warm, friendly, collaborative",
      healthScore: 76,
      sentiment: "neutral",
      status: "active",
    },
  });

  // 3. Vanguard Legal (Overdue Invoice!)
  const vanguard = await prisma.client.create({
    data: {
      name: "Atty. Claire Mendoza",
      company: "Vanguard Legal",
      email: "cmendoza@vanguardlegal.com",
      domain: "vanguardlegal.com",
      avatarColor: "#10b981",
      hourlyRate: 95,
      currency: "USD",
      retainerMonthly: null,
      sowSummary:
        "Fixed-price website migration & SEO audit ($2,400 total, 50% upfront, 50% Net-7 upon launch). Launch completed 16 days ago.",
      brandTone: "Formal, respectful, concise",
      healthScore: 81,
      sentiment: "positive",
      status: "active",
    },
  });

  // 4. Lumina Health (Urgent / Frustrated Sentiment Alert!)
  const lumina = await prisma.client.create({
    data: {
      name: "Dr. Liam Carter",
      company: "Lumina Health",
      email: "lcarter@luminahealth.co",
      domain: "luminahealth.co",
      avatarColor: "#ef4444",
      hourlyRate: 90,
      currency: "USD",
      retainerMonthly: 4000,
      sowSummary:
        "Full-stack patient booking portal maintenance, staging deployments, and weekly sprint demos. SLA: 4-hour response window for production blockers.",
      brandTone: "Reassuring, accountable, solution-focused",
      healthScore: 54,
      sentiment: "urgent",
      status: "active",
    },
  });

  // 5. Pulse Studio (Waiting on client approval)
  const pulse = await prisma.client.create({
    data: {
      name: "Sora Takahashi",
      company: "Pulse Studio",
      email: "sora@pulsestudio.design",
      domain: "pulsestudio.design",
      avatarColor: "#8b5cf6",
      hourlyRate: 75,
      currency: "USD",
      retainerMonthly: 2200,
      sowSummary:
        "Brand identity kit, social media templates (15/mo), and monthly campaign landing page.",
      brandTone: "Creative, upbeat, casual",
      healthScore: 94,
      sentiment: "positive",
      status: "active",
    },
  });

  // Emails
  const emailLumina = await prisma.emailMessage.create({
    data: {
      clientId: lumina.id,
      senderName: "Dr. Liam Carter",
      senderEmail: "lcarter@luminahealth.co",
      subject: "Booking confirmation emails not firing in staging??",
      snippet:
        "We have our clinic board demo in 5 hours and patients still aren't getting confirmation emails...",
      body: `Hi,\n\nI flagged this yesterday afternoon and haven't heard back yet. We have our clinic board demo in 5 hours and test patients still aren't receiving booking confirmation emails on staging.\n\nCan you please jump on this immediately and confirm once it's fixed? The directors are already skeptical about our launch timeline.\n\n- Liam`,
      receivedAt: hoursAgo(2),
      isRead: false,
      aiSummary:
        "Urgent staging blocker: booking confirmation emails aren't firing before a clinic board demo in 5 hours. Client is visibly frustrated by lack of update.",
      aiPriority: "urgent",
      aiSentiment: "frustrated",
      isScopeCreep: false,
      suggestedReply: `Hi Dr. Carter,\n\nApologies for the delay—I'm jumping into the staging mail logs right now to diagnose why the confirmation emails aren't firing.\n\nI will have a root-cause update for you within 45 minutes and will make sure this is resolved well before your board demo.\n\nBest,\nAlex`,
      isSimulated: true,
    },
  });

  const emailNova = await prisma.emailMessage.create({
    data: {
      clientId: novatech.id,
      senderName: "Elena Vance",
      senderEmail: "elena@novatech.io",
      subject: "Re: Quick question on Q4 metrics",
      snippet:
        "Thanks for the chart tweaks! Also quick heads-up: our VC partner moved the pitch up to Thursday...",
      body: `Hey Alex,\n\nThanks for sending over the updated ARR chart—looks super clean.\n\nAlso quick heads-up: our VC partner moved the Series A pitch up to Thursday morning, so we'll need the revised 14-slide pitch deck locked and exported by tomorrow (Wednesday) at 5:00 PM.\n\nLet me know if you need the final retention slide numbers from Finance.\n\nBest,\nElena`,
      receivedAt: hoursAgo(4),
      isRead: false,
      aiSummary:
        "Hidden deadline shift buried in a casual thread: revised 14-slide Series A pitch deck is now due tomorrow at 5:00 PM.",
      aiPriority: "high",
      aiSentiment: "neutral",
      isScopeCreep: false,
      suggestedReply: `Hi Elena,\n\nGot it—I've moved the 14-slide Series A deck to the top of my queue so you'll have the locked export by tomorrow at 5:00 PM.\n\nYes, please loop in Finance for the final retention numbers today so I can drop them straight into Slide 9.\n\nBest,\nAlex`,
      isSimulated: true,
    },
  });

  const emailKape = await prisma.emailMessage.create({
    data: {
      clientId: kapeco.id,
      senderName: "Marco Reyes",
      senderEmail: "marco@kapeco.ph",
      subject: "Love the homepage! One quick favor before launch",
      snippet:
        "The new hero section looks awesome! Before we launch Friday, could we also add 3 extra landing page sections...",
      body: `Hey Alex!\n\nThe new Shopify hero section looks awesome—the team loves it.\n\nOne quick favor before we launch on Friday: could we also add 3 extra landing page sections (our farm-to-cup story, a wholesale B2B inquiry page, and a loyalty points calculator widget)? Shouldn't take too long right?\n\nThanks heaps!\nMarco`,
      receivedAt: hoursAgo(5),
      isRead: false,
      aiSummary:
        "Client loves the homepage but requested 3 extra sections including a wholesale B2B page and loyalty calculator widget—outside SOW Section 3.2.",
      aiPriority: "high",
      aiSentiment: "positive",
      isScopeCreep: true,
      scopeCreepReason:
        "Violates SOW Section 3.2: contract covers 1 homepage redesign + 1 product template only, and explicitly excludes wholesale B2B pages and loyalty portal/widgets (~8 hrs extra work).",
      suggestedQuoteAmount: 480,
      suggestedReply: `Hi Marco,\n\nSo glad the team loves the new hero section!\n\nThe farm-to-cup section, wholesale B2B page, and loyalty calculator widget sound like great additions—they sit outside our original SOW (Section 3.2 covers the homepage + product template), so I can scope them as a fast Phase 2 add-on for $480 (~8 hours) right after we launch Friday.\n\nWould you like me to keep Friday's core launch on track and send over the quick Phase 2 approval?\n\nBest,\nAlex`,
      isSimulated: true,
    },
  });

  const emailVanguard = await prisma.emailMessage.create({
    data: {
      clientId: vanguard.id,
      senderName: "Atty. Claire Mendoza",
      senderEmail: "cmendoza@vanguardlegal.com",
      subject: "Re: Website Migration Complete & Final Handover",
      snippet:
        "Thank you Alex, the new site is running smoothly and our partners are very pleased...",
      body: `Dear Alex,\n\nThank you for the thorough handover documentation. The migrated site is running smoothly and our partners are very pleased with the speed improvements.\n\nI have forwarded your final invoice (#INV-2026-041) to our accounting team for processing.\n\nWarm regards,\nAtty. Claire Mendoza`,
      receivedAt: daysAgo(12),
      isRead: true,
      aiSummary:
        "Client confirmed satisfaction and forwarded Invoice #INV-2026-041 ($1,200) to accounting 12 days ago, but payment is now 9 days overdue.",
      aiPriority: "normal",
      aiSentiment: "positive",
      isScopeCreep: false,
      suggestedReply: `Dear Atty. Mendoza,\n\nHope you and the partners are having a great week! I wanted to gently follow up on Invoice #INV-2026-041 ($1,200) for the final website migration milestone, which was due 9 days ago.\n\nCould you let me know if accounting needs any additional details or a resent PDF copy to process it?\n\nWarm regards,\nAlex`,
      isSimulated: true,
    },
  });

  const emailPulse = await prisma.emailMessage.create({
    data: {
      clientId: pulse.id,
      senderName: "Sora Takahashi",
      senderEmail: "sora@pulsestudio.design",
      subject: "December Campaign Templates — Ready for Review?",
      snippet:
        "Sent over the Figma links 3 days ago; waiting on Sora's sign-off on color palette Option B...",
      body: `Hey Alex,\n\nThanks for sending the 15 December campaign templates! Let me review Option A vs Option B with our creative director and get back to you by tomorrow.\n\nCheers,\nSora`,
      receivedAt: daysAgo(3),
      isRead: true,
      isWaitingOnClient: true,
      aiSummary:
        "Waiting on client for 3 days: Sora promised feedback on December campaign templates (Option A vs B) but hasn't replied yet.",
      aiPriority: "low",
      aiSentiment: "positive",
      isScopeCreep: false,
      suggestedReply: `Hey Sora!\n\nJust floating this back to the top of your inbox—did you and the creative director land on Option A or Option B for the December templates? Ready to export the final assets as soon as you give the green light!\n\nBest,\nAlex`,
      isSimulated: true,
    },
  });

  // Tasks
  await prisma.task.createMany({
    data: [
      {
        clientId: lumina.id,
        emailId: emailLumina.id,
        title: "Fix staging booking confirmation emails before board demo",
        description: "Inspect SMTP/webhook logs on staging and verify test patient confirmation delivery.",
        dueDate: new Date(now.getTime() + 4 * 60 * 60 * 1000),
        priority: "urgent",
        status: "todo",
        estimatedHours: 2,
        isOutOfScope: false,
      },
      {
        clientId: novatech.id,
        emailId: emailNova.id,
        title: "Finalize & export 14-slide Series A pitch deck",
        description: "Incorporate Finance retention metrics on Slide 9 and deliver PDF + Figma link.",
        dueDate: daysFromNow(1),
        priority: "high",
        status: "in_progress",
        estimatedHours: 4,
        isOutOfScope: false,
      },
      {
        clientId: kapeco.id,
        emailId: emailKape.id,
        title: "Send Phase 2 add-on quote ($480) for B2B + Loyalty widget",
        description: "Flagged out of SOW Section 3.2. Get client approval before starting extra sections.",
        dueDate: daysFromNow(1),
        priority: "high",
        status: "todo",
        estimatedHours: 0.5,
        isOutOfScope: true,
      },
      {
        clientId: kapeco.id,
        title: "QA Shopify homepage & product template for Friday launch",
        description: "Mobile responsiveness check + checkout flow test.",
        dueDate: daysFromNow(2),
        priority: "medium",
        status: "in_progress",
        estimatedHours: 3,
        isOutOfScope: false,
      },
      {
        clientId: pulse.id,
        emailId: emailPulse.id,
        title: "Export final December social templates (Waiting on Option A/B)",
        description: "Blocked until Sora confirms palette choice.",
        dueDate: daysFromNow(3),
        priority: "low",
        status: "waiting_client",
        estimatedHours: 1.5,
        isOutOfScope: false,
      },
      {
        clientId: vanguard.id,
        emailId: emailVanguard.id,
        title: "Follow up on overdue Invoice #INV-2026-041 ($1,200)",
        description: "9 days past Net-7 due date.",
        dueDate: now,
        priority: "high",
        status: "todo",
        estimatedHours: 0.25,
        isOutOfScope: false,
      },
    ],
  });

  // Invoices
  await prisma.invoice.createMany({
    data: [
      {
        clientId: vanguard.id,
        invoiceNumber: "INV-2026-041",
        amount: 1200,
        currency: "USD",
        status: "overdue",
        dueDate: daysAgo(9),
        description: "Website Migration & SEO Audit — Final 50% Launch Milestone",
      },
      {
        clientId: novatech.id,
        invoiceNumber: "INV-2026-044",
        amount: 3200,
        currency: "USD",
        status: "sent",
        dueDate: daysFromNow(5),
        description: "December Monthly Design Retainer",
      },
      {
        clientId: lumina.id,
        invoiceNumber: "INV-2026-042",
        amount: 4000,
        currency: "USD",
        status: "paid",
        dueDate: daysAgo(4),
        paidAt: daysAgo(5),
        description: "December Full-Stack Portal Retainer",
      },
      {
        clientId: kapeco.id,
        invoiceNumber: "INV-2026-043",
        amount: 1800,
        currency: "USD",
        status: "paid",
        dueDate: daysAgo(10),
        paidAt: daysAgo(11),
        description: "Shopify Homepage & Product Template — Milestone 1",
      },
      {
        clientId: pulse.id,
        invoiceNumber: "INV-2026-045",
        amount: 2200,
        currency: "USD",
        status: "sent",
        dueDate: daysFromNow(7),
        description: "December Brand & Campaign Retainer",
      },
    ],
  });

  return { seeded: true, message: "Seeded 5 clients, 5 emails, 6 tasks, and 5 invoices" };
}

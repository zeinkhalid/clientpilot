export interface ContractRedFlagItem {
  clause: string;
  risk: "high" | "medium";
  advice: string;
}

export interface ContractDocumentItem {
  id: string;
  clientId: string;
  fileName: string;
  mimeType: string;
  fileSize: number;
  sowSummary: string;
  includedDeliverables: string; // JSON string[]
  excludedItems: string; // JSON string[]
  revisionLimit: string | null;
  paymentTerms: string | null;
  redFlags: string; // JSON ContractRedFlagItem[]
  usedLiveAI: boolean;
  createdAt: string;
}

export interface ClientHub {
  id: string;
  name: string;
  company: string;
  email: string;
  domain: string;
  avatarColor: string;
  hourlyRate: number;
  currency: string;
  retainerMonthly: number | null;
  sowSummary: string;
  brandTone: string;
  healthScore: number;
  sentiment: "positive" | "neutral" | "at_risk" | "urgent" | string;
  status: string;
  contracts?: ContractDocumentItem[];
  _count?: {
    emails: number;
    tasks: number;
    invoices: number;
    contracts?: number;
  };
}

export interface EmailItem {
  id: string;
  gmailId: string | null;
  threadId: string | null;
  clientId: string;
  senderName: string;
  senderEmail: string;
  subject: string;
  snippet: string;
  body: string;
  receivedAt: string;
  isRead: boolean;
  isWaitingOnClient: boolean;
  aiSummary: string | null;
  aiPriority: "urgent" | "high" | "normal" | "low" | string;
  aiSentiment: "frustrated" | "urgent" | "neutral" | "positive" | string;
  isScopeCreep: boolean;
  scopeCreepReason: string | null;
  suggestedQuoteAmount: number | null;
  suggestedReply: string | null;
  gmailDraftId: string | null;
  isSimulated: boolean;
  client: {
    id: string;
    name: string;
    company: string;
    email: string;
    avatarColor: string;
    hourlyRate: number;
    sowSummary: string;
    brandTone: string;
    healthScore: number;
  };
  tasks: TaskItem[];
}

export interface TaskItem {
  id: string;
  clientId: string;
  emailId: string | null;
  title: string;
  description: string | null;
  dueDate: string | null;
  priority: "urgent" | "high" | "medium" | "low" | string;
  status: "todo" | "in_progress" | "waiting_client" | "done" | string;
  estimatedHours: number | null;
  isOutOfScope: boolean;
  client?: {
    id: string;
    name: string;
    company: string;
    avatarColor: string;
  };
}

export interface InvoiceItem {
  id: string;
  clientId: string;
  invoiceNumber: string;
  amount: number;
  currency: string;
  status: "draft" | "sent" | "overdue" | "paid" | string;
  dueDate: string;
  paidAt: string | null;
  description: string;
  lastChasedAt: string | null;
  client: {
    id: string;
    name: string;
    company: string;
    email: string;
    avatarColor: string;
  };
}

export interface DashboardData {
  clients: ClientHub[];
  emails: EmailItem[];
  tasks: TaskItem[];
  invoices: InvoiceItem[];
  integrations: {
    geminiConfigured: boolean;
    gmailOAuthConfigured: boolean;
    gmailConnected: boolean;
    gmailEmail: string | null;
    lastSyncAt: string | null;
  };
  metrics: {
    urgentEmailsCount: number;
    scopeCreepCount: number;
    protectedRevenue: number;
    overdueAmount: number;
    paidThisMonth: number;
    openTasksCount: number;
    openHours: number;
  };
}

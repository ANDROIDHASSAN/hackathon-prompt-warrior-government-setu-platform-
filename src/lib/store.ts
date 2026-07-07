/**
 * Data store for mutable app state (complaints, conversations, agent logs).
 *
 * Default: an in-memory store seeded on first use — the app runs with zero
 * infra, ideal for the demo and deterministic for tests. When MONGODB_URI is
 * configured, the seed/ingest scripts persist the corpus to Atlas; complaint
 * persistence to Mongo is added by wiring `src/models` (see docs/ARCHITECTURE).
 *
 * Uniqueness of tracking IDs is enforced here.
 */
import { makeTrackingId } from "./utils";
import { redactPII } from "./pii";
import { slaFor } from "./routing";
import type { Complaint, ComplaintStatus } from "./types";

interface AgentLogEntry {
  id: string;
  conversationId: string;
  turnIndex: number;
  supervisorIntent: string;
  routedTo: string;
  toolCalls: { name: string; ms: number }[];
  citations: unknown[];
  confidence: number;
  guardianFlags: string[];
  totalMs: number;
  at: string;
}

// Module-level singletons survive across requests within a warm process.
const g = globalThis as unknown as {
  __setuStore?: {
    complaints: Map<string, Complaint>;
    logs: AgentLogEntry[];
    seq: number;
  };
};

function db() {
  if (!g.__setuStore) {
    g.__setuStore = { complaints: new Map(), logs: [], seq: 0 };
  }
  return g.__setuStore;
}

function nowIso(): string {
  return new Date().toISOString();
}

export interface FileComplaintInput {
  rawText: string;
  department: string;
  departmentId: string;
  category: string;
  priority: Complaint["priority"];
  language: string;
  userId?: string;
  mediaUrl?: string;
  severityFromVision?: string;
  geo?: { lat: number; lng: number };
  address?: string;
  nagarSevakName?: string;
  nagarSevakPhone?: string;
  nagarSevakMessage?: string;
  nagarSevakMessageStatus?: "sent" | "failed" | "not_applicable";
  nagarSevakWard?: string;
}

export function fileComplaint(input: FileComplaintInput): Complaint {
  const store = db();
  store.seq += 1;
  let trackingId = makeTrackingId(store.seq);
  while (store.complaints.has(trackingId)) {
    store.seq += 1;
    trackingId = makeTrackingId(store.seq);
  }
  const slaDays = slaFor(input.departmentId);
  const createdAt = nowIso();
  const slaDueAt = new Date(Date.now() + slaDays * 86_400_000).toISOString();
  
  const timeline: { status: string; note: string; at: string }[] = [
    { status: "filed", note: "Complaint received by SETU.", at: createdAt }
  ];

  if (input.nagarSevakMessageStatus === "sent" && input.nagarSevakName) {
    timeline.push({
      status: "acknowledged", // or customized status string
      note: `Alert SMS sent to Nagar Sevak ${input.nagarSevakName} (${input.nagarSevakPhone}) representing ${input.nagarSevakWard || "local ward"}.`,
      at: createdAt
    });
  }

  const complaint: Complaint = {
    trackingId,
    userId: input.userId,
    rawText: redactPII(input.rawText), // PII removed before persisting (§9)
    department: input.department,
    category: input.category,
    priority: input.priority,
    severityFromVision: input.severityFromVision,
    mediaUrl: input.mediaUrl,
    geo: input.geo,
    address: input.address,
    status: "filed",
    slaDueAt,
    timeline,
    language: input.language,
    createdAt,
    updatedAt: createdAt,
    nagarSevakName: input.nagarSevakName,
    nagarSevakPhone: input.nagarSevakPhone,
    nagarSevakMessage: input.nagarSevakMessage,
    nagarSevakMessageStatus: input.nagarSevakMessageStatus,
  };
  store.complaints.set(trackingId, complaint);
  return complaint;
}

export function getComplaint(trackingId: string): Complaint | undefined {
  return db().complaints.get(trackingId.toUpperCase());
}

export function listComplaints(userId?: string): Complaint[] {
  const all = [...db().complaints.values()].sort((a, b) =>
    b.createdAt.localeCompare(a.createdAt),
  );
  return userId ? all.filter((c) => c.userId === userId) : all;
}

export function updateComplaintStatus(
  trackingId: string,
  status: ComplaintStatus,
  note: string,
): Complaint | undefined {
  const c = getComplaint(trackingId);
  if (!c) return undefined;
  c.status = status;
  c.updatedAt = nowIso();
  c.timeline.push({ status, note, at: c.updatedAt });
  return c;
}

/** Escalate complaints past their SLA that are not resolved. Returns count. */
export function escalateOverdue(): number {
  const now = Date.now();
  let escalated = 0;
  for (const c of db().complaints.values()) {
    if (
      c.status !== "resolved" &&
      c.status !== "escalated" &&
      new Date(c.slaDueAt).getTime() < now
    ) {
      updateComplaintStatus(c.trackingId, "escalated", "Auto-escalated past SLA.");
      escalated += 1;
    }
  }
  return escalated;
}

export function recordAgentLog(entry: Omit<AgentLogEntry, "id" | "at">): void {
  const store = db();
  store.logs.push({ ...entry, id: `log-${store.logs.length + 1}`, at: nowIso() });
  if (store.logs.length > 500) store.logs.shift();
}

export function recentAgentLogs(limit = 50): AgentLogEntry[] {
  return db().logs.slice(-limit).reverse();
}

export interface AnalyticsSummary {
  total: number;
  byStatus: Record<string, number>;
  byDepartment: Record<string, number>;
  byPriority: Record<string, number>;
}

export function analytics(): AnalyticsSummary {
  const complaints = [...db().complaints.values()];
  const byStatus: Record<string, number> = {};
  const byDepartment: Record<string, number> = {};
  const byPriority: Record<string, number> = {};
  for (const c of complaints) {
    byStatus[c.status] = (byStatus[c.status] ?? 0) + 1;
    byDepartment[c.department] = (byDepartment[c.department] ?? 0) + 1;
    byPriority[c.priority] = (byPriority[c.priority] ?? 0) + 1;
  }
  return { total: complaints.length, byStatus, byDepartment, byPriority };
}

/** Reset — used only by tests to isolate state. */
export function __resetStore(): void {
  g.__setuStore = { complaints: new Map(), logs: [], seq: 0 };
}

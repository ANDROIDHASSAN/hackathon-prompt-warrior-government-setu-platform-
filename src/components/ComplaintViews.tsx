import { Badge } from "@/components/ui/badge";
import type { Complaint, ComplaintStatus } from "@/lib/types";

const STATUS_TONE: Record<ComplaintStatus, "neutral" | "ashoka" | "green" | "warn" | "danger"> = {
  filed: "ashoka",
  acknowledged: "ashoka",
  in_progress: "warn",
  resolved: "green",
  escalated: "danger",
};

const STATUS_LABEL: Record<ComplaintStatus, string> = {
  filed: "Filed",
  acknowledged: "Acknowledged",
  in_progress: "In progress",
  resolved: "Resolved",
  escalated: "Escalated",
};

export function StatusBadge({ status }: { status: ComplaintStatus }) {
  return <Badge tone={STATUS_TONE[status]}>{STATUS_LABEL[status]}</Badge>;
}

export function ComplaintTimeline({ complaint }: { complaint: Complaint }) {
  return (
    <ol className="relative space-y-4 border-l-2 border-[var(--border)] pl-5">
      {complaint.timeline.map((t, i) => (
        <li key={i} className="relative">
          <span
            className="absolute -left-[1.65rem] top-1 h-3 w-3 rounded-full bg-[var(--ashoka)]"
            aria-hidden
          />
          <div className="font-medium">{STATUS_LABEL[t.status as ComplaintStatus] ?? t.status}</div>
          <div className="text-sm text-[var(--muted)]">{t.note}</div>
          <time className="text-xs text-[var(--muted)]" dateTime={t.at}>
            {new Date(t.at).toLocaleString("en-IN")}
          </time>
        </li>
      ))}
    </ol>
  );
}

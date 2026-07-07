"use client";

import Link from "next/link";
import { CheckCircle2, HelpCircle, FileText, MapPin } from "lucide-react";
import type { AgentResult } from "@/agents/types";
import { Badge } from "@/components/ui/badge";

/** Renders the structured actions attached to an assistant turn (schemes,
 *  document checklists, filed complaints) inline under the spoken answer. */
export function SchemeRecommendations({ result }: { result: AgentResult }) {
  return (
    <div className="mt-3 space-y-3">
      {result.actions.map((action, i) => {
        if (action.type === "recommend_scheme") {
          const schemes = (action.payload?.schemes as SchemeRec[] | undefined) ?? [];
          return schemes.length ? <SchemeList key={i} schemes={schemes} /> : null;
        }
        if (action.type === "fetch_document") {
          return <DocumentChecklist key={i} payload={action.payload} />;
        }
        if (action.type === "file_complaint") {
          return <FiledComplaint key={i} payload={action.payload} />;
        }
        return null;
      })}
    </div>
  );
}

interface SchemeRec {
  id: string;
  name: string;
  eligible: boolean;
  reasons: string[];
  benefits: string;
  applyUrl: string;
}

function SchemeList({ schemes }: { schemes: SchemeRec[] }) {
  return (
    <ul className="space-y-2">
      {schemes.map((s) => (
        <li
          key={s.id}
          className="rounded-[var(--radius)] border border-[var(--border)] bg-[var(--bg)] p-3"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-semibold text-[var(--ink)]">{s.name}</span>
            {s.eligible ? (
              <Badge tone="green">
                <CheckCircle2 className="h-4 w-4" aria-hidden /> Eligible
              </Badge>
            ) : (
              <Badge tone="warn">
                <HelpCircle className="h-4 w-4" aria-hidden /> Check criteria
              </Badge>
            )}
          </div>
          <p className="mt-1 text-sm text-[var(--muted)]">{s.benefits}</p>
          {s.reasons[0] && <p className="mt-1 text-sm">{s.reasons[0]}</p>}
          <a
            href={s.applyUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-2 inline-block text-sm font-medium text-[var(--ashoka)] underline"
          >
            How to apply →
          </a>
        </li>
      ))}
    </ul>
  );
}

function DocumentChecklist({ payload }: { payload?: Record<string, unknown> }) {
  const checklist =
    (payload?.checklist as { name: string; viaDigiLocker: boolean }[] | undefined) ?? [];
  const steps = (payload?.steps as string[] | undefined) ?? [];
  return (
    <div className="rounded-[var(--radius)] border border-[var(--border)] bg-[var(--bg)] p-3">
      <div className="mb-2 flex items-center gap-1.5 font-semibold">
        <FileText className="h-4 w-4" aria-hidden /> Documents you’ll need
      </div>
      <ul className="space-y-1 text-sm">
        {checklist.map((d, i) => (
          <li key={i} className="flex items-center gap-2">
            <span aria-hidden>•</span>
            {d.name}
            {d.viaDigiLocker && <Badge tone="ashoka">DigiLocker</Badge>}
          </li>
        ))}
      </ul>
      {steps.length > 0 && (
        <ol className="mt-2 list-decimal space-y-1 pl-5 text-sm text-[var(--muted)]">
          {steps.map((s, i) => (
            <li key={i}>{s}</li>
          ))}
        </ol>
      )}
    </div>
  );
}

function FiledComplaint({ payload }: { payload?: Record<string, unknown> }) {
  const trackingId = payload?.trackingId as string | undefined;
  if (!trackingId) return null;
  return (
    <div className="rounded-[var(--radius)] border border-[var(--green)]/40 bg-[var(--green)]/8 p-3">
      <div className="flex items-center gap-1.5 font-semibold text-[var(--green)]">
        <MapPin className="h-4 w-4" aria-hidden /> Complaint filed
      </div>
      <p className="mt-1 text-sm">
        Tracking ID:{" "}
        <Link href={`/complaints/${trackingId}`} className="tabular font-semibold underline">
          {trackingId}
        </Link>
      </p>
      <p className="text-sm text-[var(--muted)]">
        Department: {String(payload?.department ?? "")} · Priority:{" "}
        {String(payload?.priority ?? "")}
      </p>
    </div>
  );
}

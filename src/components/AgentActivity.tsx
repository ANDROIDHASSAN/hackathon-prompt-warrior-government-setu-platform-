"use client";

import { Activity, ShieldCheck, Link2 } from "lucide-react";
import type { AgentResult } from "@/agents/types";
import { Badge } from "@/components/ui/badge";

const AGENT_LABEL: Record<string, string> = {
  supervisor: "Supervisor",
  yojana: "Yojana (schemes)",
  document: "Document",
  grievance: "Grievance",
  language: "Language",
  guardian: "Guardian",
};

/** The transparency panel (spec §11.5): shows the live multi-agent routing,
 *  tool calls, citations, guardian flags and confidence for the latest turn. */
export function AgentActivity({ result }: { result?: AgentResult }) {
  return (
    <aside
      aria-label="Agent activity"
      className="rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--surface)] p-4"
    >
      <div className="flex items-center gap-2 font-semibold">
        <Activity className="h-5 w-5 text-[var(--ashoka)]" aria-hidden />
        Agent Activity
      </div>

      {!result ? (
        <p className="mt-3 text-sm text-[var(--muted)]">
          Ask something and watch SETU’s specialist agents route, retrieve, and verify — live.
        </p>
      ) : (
        <div className="mt-3 space-y-4 text-sm">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="ashoka">{AGENT_LABEL[result.agent] ?? result.agent}</Badge>
            <Badge tone={result.confidence >= 0.7 ? "green" : "warn"}>
              confidence {(result.confidence * 100).toFixed(0)}%
            </Badge>
            {result.needsHuman && <Badge tone="warn">needs human</Badge>}
            <Badge tone="neutral">lang: {result.language}</Badge>
          </div>

          <ol className="space-y-1.5">
            {result.trace.map((step, i) => (
              <li key={i} className="flex gap-2">
                <span className="tabular text-[var(--muted)]">{i + 1}.</span>
                <span>
                  <span className="font-medium">{step.step}</span>
                  <span className="text-[var(--muted)]"> — {step.detail}</span>
                </span>
              </li>
            ))}
          </ol>

          {result.citations.length > 0 && (
            <div>
              <div className="mb-1 flex items-center gap-1.5 font-medium">
                <Link2 className="h-4 w-4" aria-hidden /> Sources
              </div>
              <ul className="space-y-1">
                {result.citations.map((c, i) => (
                  <li key={i}>
                    {c.url ? (
                      <a
                        href={c.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[var(--ashoka)] underline"
                      >
                        {c.title}
                      </a>
                    ) : (
                      <span>{c.title}</span>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="flex items-center gap-1.5 text-[var(--green)]">
            <ShieldCheck className="h-4 w-4" aria-hidden />
            Guardian verified before display
          </div>
        </div>
      )}
    </aside>
  );
}

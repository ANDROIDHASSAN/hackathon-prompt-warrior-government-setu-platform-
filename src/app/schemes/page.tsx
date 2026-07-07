"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, HelpCircle, XCircle, ExternalLink, Volume2, Send, Mic } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { searchSchemes, speak, stopSpeaking, type SchemeSearchRow } from "@/lib/client";
import { useSession } from "@/store/session";
import { useVoiceStore } from "@/store/voice";
import { useVoice } from "@/hooks/useVoice";
import { t } from "@/lib/i18n";

export default function SchemesPage() {
  const { lang, profile } = useSession();
  const [query, setQuery] = useState("");
  const [rows, setRows] = useState<SchemeSearchRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);

  const schemesQuery = useVoiceStore((s) => s.schemesQuery);
  const setSchemesQuery = useVoiceStore((s) => s.setSchemesQuery);

  async function run(q: string) {
    setLoading(true);
    setSearched(true);
    try {
      setRows(await searchSchemes(q, profile));
    } finally {
      setLoading(false);
    }
  }

  // Load the full catalogue on first visit (a browsable list view).
  useEffect(() => {
    void run("");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (schemesQuery) {
      setQuery(schemesQuery);
      void run(schemesQuery);
      setSchemesQuery("");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [schemesQuery]);

  const { listening, start: startVoice, stop: stopVoice } = useVoice({
    lang,
    onFinal: (transcript) => {
      setQuery(transcript);
      void run(transcript);
    },
    onError: (err) => {
      console.error("Voice input error:", err);
    }
  });

  return (
    <div className="mx-auto max-w-[720px] px-4 py-6">
      <h1 className="text-2xl font-bold">{t(lang, "schemes.title")}</h1>
      <p className="mt-1 text-[var(--muted)]">
        {rows.length > 0 ? `${rows.length} schemes` : "Loading…"} · tap{" "}
        <span className="font-medium text-[var(--ink)]">Listen</span> on any card to hear it read aloud.
      </p>
      <form
        className="mt-4 flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          void run(query);
        }}
      >
        <label className="flex-1 relative flex items-center">
          <span className="sr-only">Search schemes</span>
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="e.g. housing, farmer support, girl child savings"
            className="min-h-[48px] w-full rounded-[var(--radius)] border border-[var(--border)] bg-[var(--surface)] pl-4 pr-12 text-lg"
            data-testid="scheme-search"
          />
          <button
            type="button"
            onClick={listening ? stopVoice : startVoice}
            className={`absolute right-2 p-2 rounded-full border transition-all duration-200 ${
              listening
                ? "bg-red-50 text-red-600 border-red-200 animate-pulse"
                : "text-[var(--muted)] hover:text-black hover:bg-black/5"
            }`}
            aria-label={listening ? "Stop listening" : "Voice search"}
          >
            {listening ? <XCircle className="h-5 w-5 animate-pulse" /> : <Mic className="h-5 w-5" />}
          </button>
        </label>
        <Button type="submit" size="md" disabled={loading}>
          {loading ? "…" : "Search"}
        </Button>
      </form>

      <div className="mt-6 space-y-4">
        {searched && !loading && rows.length === 0 && (
          <p className="text-[var(--muted)]">No schemes matched. Try another word.</p>
        )}
        {rows.map((row) => (
          <Card key={row.scheme.schemeId}>
            <div className="flex flex-wrap items-start justify-between gap-2">
              <h2 className="text-xl font-semibold">{row.scheme.name}</h2>
              <EligibilityBadge
                eligible={row.eligible}
                unknown={row.unknowns.length > 0}
                lang={lang}
              />
            </div>
            <p className="mt-1 text-sm text-[var(--muted)]">
              {row.scheme.ministry} · {row.scheme.category} ·{" "}
              {row.scheme.level === "central" ? "Central" : row.scheme.state}
            </p>
            <p className="mt-2">{row.scheme.summary}</p>
            <p className="mt-2 text-sm">
              <span className="font-medium">Benefit:</span> {row.scheme.benefits}
            </p>
            {row.reasons[0] && (
              <p className="mt-2 text-sm text-[var(--muted)]">{row.reasons[0]}</p>
            )}
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <Button
                variant="outline"
                size="md"
                onClick={() => {
                  stopSpeaking();
                  void speak(summarize(row), lang);
                }}
                aria-label={`Listen to a summary of ${row.scheme.name}`}
              >
                <Volume2 className="h-4 w-4" aria-hidden /> Listen
              </Button>
              <Button asChild size="md">
                <a href={row.scheme.applyUrl} target="_blank" rel="noopener noreferrer">
                  <Send className="h-4 w-4" aria-hidden /> Apply with SETU
                </a>
              </Button>
              <a
                href={row.scheme.sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="ml-auto inline-flex items-center gap-1 text-sm text-[var(--muted)] underline"
              >
                {t(lang, "schemes.source")} <ExternalLink className="h-3.5 w-3.5" aria-hidden />
              </a>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}

/** A spoken summary of a scheme: what it is, who it's for, benefit, how to apply. */
function summarize(row: SchemeSearchRow): string {
  const s = row.scheme;
  const elig = row.eligible
    ? "Based on your profile, you appear eligible."
    : row.reasons[0] ?? "Check the eligibility criteria before applying.";
  return `${s.name}. ${s.summary} Benefit: ${s.benefits} ${elig} To apply, open the official portal from the Apply button, and I can walk you through the documents you'll need.`;
}

function EligibilityBadge({
  eligible,
  unknown,
  lang,
}: {
  eligible: boolean;
  unknown: boolean;
  lang: import("@/lib/i18n").LangCode;
}) {
  if (eligible && !unknown)
    return (
      <Badge tone="green">
        <CheckCircle2 className="h-4 w-4" aria-hidden /> {t(lang, "schemes.eligible")}
      </Badge>
    );
  if (eligible && unknown)
    return (
      <Badge tone="warn">
        <HelpCircle className="h-4 w-4" aria-hidden /> {t(lang, "schemes.check")}
      </Badge>
    );
  return (
    <Badge tone="danger">
      <XCircle className="h-4 w-4" aria-hidden /> {t(lang, "schemes.notEligible")}
    </Badge>
  );
}

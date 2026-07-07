"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { StatusBadge } from "@/components/ComplaintViews";
import { listComplaints } from "@/lib/client";
import { useSession } from "@/store/session";
import { t } from "@/lib/i18n";
import type { Complaint } from "@/lib/types";

export default function ComplaintsPage() {
  const { lang } = useSession();
  const router = useRouter();
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [trackId, setTrackId] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    listComplaints()
      .then(setComplaints)
      .catch(() => setComplaints([]))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="mx-auto max-w-[720px] px-4 py-6">
      <h1 className="text-2xl font-bold">{t(lang, "complaints.title")}</h1>

      <form
        className="mt-4 flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (trackId.trim()) router.push(`/complaints/${trackId.trim().toUpperCase()}`);
        }}
      >
        <label className="flex-1">
          <span className="sr-only">{t(lang, "complaints.track")}</span>
          <input
            value={trackId}
            onChange={(e) => setTrackId(e.target.value)}
            placeholder="SETU-2026-000001"
            className="tabular min-h-[48px] w-full rounded-[var(--radius)] border border-[var(--border)] bg-[var(--surface)] px-4 text-lg"
            data-testid="track-input"
          />
        </label>
        <Button type="submit" size="md">
          {t(lang, "complaints.track")}
        </Button>
      </form>

      <div className="mt-6 space-y-3">
        {loading ? (
          <p className="text-[var(--muted)]">Loading…</p>
        ) : complaints.length === 0 ? (
          <Card>
            <p className="text-[var(--muted)]">{t(lang, "complaints.empty")}</p>
            <Link
              href="/chat"
              className="mt-3 inline-block font-medium text-[var(--ashoka)] underline"
            >
              {t(lang, "nav.chat")} →
            </Link>
          </Card>
        ) : (
          complaints.map((c) => (
            <Link key={c.trackingId} href={`/complaints/${c.trackingId}`} className="block">
              <Card className="transition-colors hover:border-[var(--ashoka)]">
                <div className="flex items-center justify-between gap-2">
                  <span className="tabular font-semibold">{c.trackingId}</span>
                  <StatusBadge status={c.status} />
                </div>
                <p className="mt-1 text-sm text-[var(--muted)]">
                  {c.department} · {c.priority}
                </p>
                <p className="mt-1 line-clamp-2">{c.rawText}</p>
              </Card>
            </Link>
          ))
        )}
      </div>
    </div>
  );
}

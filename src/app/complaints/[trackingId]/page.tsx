"use client";

import { use, useEffect, useState } from "react";
import Link from "next/link";
import { Volume2, MapPin, ImageIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { StatusBadge, ComplaintTimeline } from "@/components/ComplaintViews";
import { getComplaint, speak } from "@/lib/client";
import { useSession } from "@/store/session";
import type { Complaint } from "@/lib/types";

export default function ComplaintDetailPage({
  params,
}: {
  params: Promise<{ trackingId: string }>;
}) {
  const { trackingId } = use(params);
  const { lang } = useSession();
  const [complaint, setComplaint] = useState<Complaint | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getComplaint(trackingId)
      .then(setComplaint)
      .catch(() => setComplaint(null))
      .finally(() => setLoading(false));
  }, [trackingId]);

  if (loading) {
    return <p className="mx-auto max-w-[720px] px-4 py-10 text-[var(--muted)]">Loading…</p>;
  }

  if (!complaint) {
    return (
      <div className="mx-auto max-w-[720px] px-4 py-10">
        <p className="text-[var(--muted)]">
          No complaint found for <span className="tabular">{trackingId}</span>.
        </p>
        <Link href="/complaints" className="mt-3 inline-block text-[var(--ashoka)] underline">
          ← Back to complaints
        </Link>
      </div>
    );
  }

  const spoken = `Complaint ${complaint.trackingId} with ${complaint.department} is ${complaint.status}.`;

  return (
    <div className="mx-auto max-w-[720px] px-4 py-6">
      <Link href="/complaints" className="text-[var(--ashoka)] underline">
        ← Back
      </Link>
      <Card className="mt-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h1 className="tabular text-2xl font-bold">{complaint.trackingId}</h1>
          <StatusBadge status={complaint.status} />
        </div>
        <p className="mt-2 text-[var(--muted)]">
          {complaint.department} · Priority {complaint.priority} · Filed{" "}
          {new Date(complaint.createdAt).toLocaleDateString("en-IN")}
        </p>
        <p className="mt-3 text-slate-800 font-medium">{complaint.rawText}</p>

        {complaint.mediaUrl && (
          <div className="mt-4">
            <h4 className="text-xs uppercase font-bold text-slate-400 tracking-wider mb-2">Complaint Photo</h4>
            <a
              href={complaint.mediaUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="block overflow-hidden rounded-xl border border-[var(--border)] max-w-sm hover:opacity-95 transition-opacity"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={complaint.mediaUrl}
                alt="Civic issue photo"
                className="w-full max-h-[220px] object-cover"
              />
            </a>
          </div>
        )}

        {complaint.address && (
          <div className="mt-4 border-t border-[var(--border)] pt-3">
            <h4 className="text-xs uppercase font-bold text-slate-400 tracking-wider">Physical Address</h4>
            <p className="text-sm text-slate-700 mt-1 flex items-center gap-1.5 font-sans">
              <MapPin className="h-4 w-4 text-[var(--saffron)] shrink-0" />
              {complaint.address}
            </p>
          </div>
        )}

        {complaint.geo && (
          <div className="mt-4 border-t border-[var(--border)] pt-3">
            <h4 className="text-xs uppercase font-bold text-slate-400 tracking-wider mb-2">Map Coordinates</h4>
            <p className="text-xs font-mono text-[var(--muted)] flex items-center gap-1">
              Latitude: {complaint.geo.lat.toFixed(6)}, Longitude: {complaint.geo.lng.toFixed(6)}
            </p>
            <div className="mt-2.5 rounded-lg overflow-hidden border border-[var(--border)]">
              <iframe
                src={`https://www.openstreetmap.org/export/embed.html?bbox=${complaint.geo.lng - 0.005}%2C${complaint.geo.lat - 0.005}%2C${complaint.geo.lng + 0.005}%2C${complaint.geo.lat + 0.005}&layer=mapnik&marker=${complaint.geo.lat}%2C${complaint.geo.lng}`}
                width="100%"
                height="220"
                className="border-0"
                title="OpenStreetMap"
              />
            </div>
          </div>
        )}

        <Button
          variant="outline"
          size="md"
          className="mt-4"
          onClick={() => void speak(spoken, lang)}
        >
          <Volume2 className="h-4 w-4" aria-hidden /> Read status aloud
        </Button>
      </Card>

      <h2 className="mt-6 mb-3 text-lg font-semibold">Timeline</h2>
      <ComplaintTimeline complaint={complaint} />
    </div>
  );
}

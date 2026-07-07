"use client";

import { useCallback, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { StatusBadge } from "@/components/ComplaintViews";
import type { Complaint } from "@/lib/types";

interface Analytics {
  total: number;
  byStatus: Record<string, number>;
  byDepartment: Record<string, number>;
  byPriority: Record<string, number>;
}

export default function AdminPage() {
  const [authed, setAuthed] = useState(false);
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [analytics, setAnalytics] = useState<Analytics | null>(null);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    const [c, a] = await Promise.all([
      fetch("/api/admin/complaints"),
      fetch("/api/admin/analytics"),
    ]);
    if (c.status === 403 || a.status === 403) {
      setAuthed(false);
      return;
    }
    setAuthed(true);
    setComplaints(((await c.json()) as { complaints: Complaint[] }).complaints);
    setAnalytics(((await a.json()) as { analytics: Analytics }).analytics);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function signIn() {
    setError("");
    const res = await fetch("/api/auth/demo", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ role: "admin", name: "Officer" }),
    });
    if (res.ok) void load();
    else setError("Sign-in failed.");
  }

  async function signOut() {
    await fetch("/api/auth/demo", { method: "DELETE" });
    setAuthed(false);
    setComplaints([]);
    setAnalytics(null);
  }

  if (!authed) {
    return (
      <div className="mx-auto max-w-[480px] px-4 py-12 text-center">
        <h1 className="text-2xl font-bold">Officer dashboard</h1>
        <p className="mt-2 text-[var(--muted)]">
          Admin access is role-gated server-side. Sign in as a demo officer to view the
          grievance queue and analytics.
        </p>
        <Button size="lg" className="mt-5" onClick={signIn} data-testid="admin-signin">
          Sign in as officer (demo)
        </Button>
        {error && <p className="mt-2 text-[var(--danger)]">{error}</p>}
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[900px] px-4 py-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Officer dashboard</h1>
        <Button variant="ghost" onClick={signOut}>
          Sign out
        </Button>
      </div>

      {analytics && (
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Stat label="Total" value={analytics.total} />
          <Stat label="Escalated" value={analytics.byStatus.escalated ?? 0} />
          <Stat label="Resolved" value={analytics.byStatus.resolved ?? 0} />
          <Stat label="Critical" value={analytics.byPriority.critical ?? 0} />
        </div>
      )}

      {analytics && Object.keys(analytics.byDepartment).length > 0 && (
        <Card className="mt-4">
          <h2 className="font-semibold">By department</h2>
          <div className="mt-3 space-y-2">
            {Object.entries(analytics.byDepartment).map(([dept, count]) => (
              <div key={dept} className="flex items-center gap-3">
                <span className="w-52 shrink-0 text-sm">{dept}</span>
                <div className="h-3 flex-1 overflow-hidden rounded-full bg-black/5">
                  <div
                    className="h-full bg-[var(--ashoka)]"
                    style={{ width: `${(count / analytics.total) * 100}%` }}
                  />
                </div>
                <span className="tabular w-8 text-right text-sm">{count}</span>
              </div>
            ))}
          </div>
        </Card>
      )}

      <h2 className="mt-6 mb-3 text-lg font-semibold">Grievance queue</h2>
      {complaints.length === 0 ? (
        <p className="text-[var(--muted)]">No complaints filed yet.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[var(--border)] text-[var(--muted)]">
                <th className="py-2 pr-3">Tracking ID</th>
                <th className="py-2 pr-3">Department</th>
                <th className="py-2 pr-3">Priority</th>
                <th className="py-2 pr-3">Status</th>
              </tr>
            </thead>
            <tbody>
              {complaints.map((c) => (
                <tr key={c.trackingId} className="border-b border-[var(--border)]">
                  <td className="tabular py-2 pr-3">{c.trackingId}</td>
                  <td className="py-2 pr-3">{c.department}</td>
                  <td className="py-2 pr-3">
                    <Badge tone={c.priority === "critical" ? "danger" : "neutral"}>
                      {c.priority}
                    </Badge>
                  </td>
                  <td className="py-2 pr-3">
                    <StatusBadge status={c.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <Card className="text-center">
      <div className="tabular text-3xl font-bold text-[var(--ashoka)]">{value}</div>
      <div className="text-sm text-[var(--muted)]">{label}</div>
    </Card>
  );
}

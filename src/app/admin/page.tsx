"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardTitle, CardBody } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { StatusBadge, ComplaintTimeline } from "@/components/ComplaintViews";
import { SchemesManagement } from "@/components/SchemesManagement";
import type { Complaint, ComplaintStatus } from "@/lib/types";
import { DEPARTMENTS } from "@/lib/routing";
import {
  Search,
  Filter,
  RefreshCw,
  Eye,
  Calendar,
  User,
  MapPin,
  ImageIcon,
  AlertTriangle,
  CheckCircle2,
  Clock,
  ArrowRight,
  ArrowLeft,
  X,
  Plus,
  ShieldAlert,
  Activity,
  LayoutDashboard,
  Map
} from "lucide-react";
import GrievanceMap from "@/components/GrievanceMap";

interface Analytics {
  total: number;
  byStatus: Record<string, number>;
  byDepartment: Record<string, number>;
  byPriority: Record<string, number>;
}

const COLUMNS: {
  id: ComplaintStatus;
  label: string;
  dotColor: string;
  bgColor: string;
  hoverColor: string;
  borderColor: string;
}[] = [
  {
    id: "filed",
    label: "Filed (New)",
    dotColor: "bg-blue-500",
    bgColor: "bg-blue-50/40",
    hoverColor: "hover:bg-blue-50/70",
    borderColor: "border-blue-200",
  },
  {
    id: "acknowledged",
    label: "Acknowledged",
    dotColor: "bg-indigo-500",
    bgColor: "bg-indigo-50/40",
    hoverColor: "hover:bg-indigo-50/70",
    borderColor: "border-indigo-200",
  },
  {
    id: "in_progress",
    label: "In Progress",
    dotColor: "bg-amber-500",
    bgColor: "bg-amber-50/30",
    hoverColor: "hover:bg-amber-50/50",
    borderColor: "border-amber-200",
  },
  {
    id: "escalated",
    label: "Escalated",
    dotColor: "bg-rose-500",
    bgColor: "bg-rose-50/40",
    hoverColor: "hover:bg-rose-50/70",
    borderColor: "border-rose-200",
  },
  {
    id: "resolved",
    label: "Resolved",
    dotColor: "bg-emerald-500",
    bgColor: "bg-emerald-50/40",
    hoverColor: "hover:bg-emerald-50/70",
    borderColor: "border-emerald-200",
  },
];

function timeAgo(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

function slaStatus(slaDueStr: string): { text: string; overdue: boolean } {
  const diff = new Date(slaDueStr).getTime() - Date.now();
  if (diff < 0) {
    return { text: "Overdue", overdue: true };
  }
  const hours = Math.floor(diff / 3600000);
  if (hours < 24) return { text: `${hours}h left`, overdue: false };
  const days = Math.floor(hours / 24);
  return { text: `${days}d left`, overdue: false };
}

export default function AdminPage() {
  const router = useRouter();
  const [authed, setAuthed] = useState(false);
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [analytics, setAnalytics] = useState<Analytics | null>(null);
  const [recentLogs, setRecentLogs] = useState<any[]>([]);
  const [session, setSession] = useState<{ role: string; name: string } | null>(null);
  const [activeTab, setActiveTab] = useState<"board" | "logs" | "map" | "schemes">("board");
  const [selectedLoginDept, setSelectedLoginDept] = useState(DEPARTMENTS[0]!.name);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  // Search & Filter state
  const [searchQuery, setSearchQuery] = useState("");
  const [deptFilter, setDeptFilter] = useState("all");
  const [priorityFilter, setPriorityFilter] = useState("all");

  // Selected complaint modal
  const [selectedComplaint, setSelectedComplaint] = useState<Complaint | null>(null);
  const [customNote, setCustomNote] = useState("");
  const [actionLoading, setActionLoading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [c, a] = await Promise.all([
        fetch("/api/admin/complaints"),
        fetch("/api/admin/analytics"),
      ]);
      if (c.status === 403 || a.status === 403) {
        setAuthed(false);
        return;
      }
      setAuthed(true);
      const cData = (await c.json()) as { complaints: Complaint[] };
      const aData = (await a.json()) as {
        analytics: Analytics;
        recentLogs: any[];
        session: { role: string; name: string } | null;
      };
      setComplaints(cData.complaints);
      setAnalytics(aData.analytics);
      setRecentLogs(aData.recentLogs || []);
      setSession(aData.session || null);
    } catch {
      setError("Failed to load dashboard data.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (!loading && !authed) {
      router.push("/admin/login");
    }
  }, [authed, loading, router]);

  async function signInOfficer(dept: string) {
    setError("");
    const res = await fetch("/api/auth/demo", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ role: "admin", name: `Officer - ${dept}` }),
    });
    if (res.ok) void load();
    else setError("Sign-in failed.");
  }

  async function signInSuperAdmin() {
    setError("");
    const res = await fetch("/api/auth/demo", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ role: "super-admin", name: "Super Admin" }),
    });
    if (res.ok) void load();
    else setError("Sign-in failed.");
  }

  async function signOut() {
    await fetch("/api/auth/demo", { method: "DELETE" });
    setAuthed(false);
    setComplaints([]);
    setAnalytics(null);
    setRecentLogs([]);
    setSession(null);
  }

  // Update status function (API call + optimistic updates)
  async function transitionStatus(
    trackingId: string,
    newStatus: ComplaintStatus,
    note?: string
  ) {
    setActionLoading(true);
    const originalComplaints = [...complaints];

    // Optimistically update UI
    setComplaints((prev) =>
      prev.map((c) => {
        if (c.trackingId === trackingId) {
          const now = new Date().toISOString();
          return {
            ...c,
            status: newStatus,
            updatedAt: now,
            timeline: [
              ...c.timeline,
              { status: newStatus, note: note || `Status transitioned to ${newStatus}.`, at: now },
            ],
          };
        }
        return c;
      })
    );

    // If modal is open for this complaint, update the modal view too
    if (selectedComplaint && selectedComplaint.trackingId === trackingId) {
      const now = new Date().toISOString();
      setSelectedComplaint((prev) => {
        if (!prev) return null;
        return {
          ...prev,
          status: newStatus,
          updatedAt: now,
          timeline: [
            ...prev.timeline,
            { status: newStatus, note: note || `Status transitioned to ${newStatus}.`, at: now },
          ],
        };
      });
    }

    try {
      const res = await fetch("/api/admin/complaints", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          trackingId,
          status: newStatus,
          note: note || `Status transitioned to ${newStatus}.`,
        }),
      });

      if (!res.ok) {
        throw new Error("Failed to transition status");
      }

      // Reload analytics silently to update stats
      const aRes = await fetch("/api/admin/analytics");
      if (aRes.ok) {
        const aData = (await aRes.json()) as { analytics: Analytics };
        setAnalytics(aData.analytics);
      }
    } catch {
      // Revert on error
      setComplaints(originalComplaints);
      if (selectedComplaint && selectedComplaint.trackingId === trackingId) {
        setSelectedComplaint(originalComplaints.find((c) => c.trackingId === trackingId) || null);
      }
      alert("Error updating status. Please try again.");
    } finally {
      setActionLoading(false);
      setCustomNote("");
    }
  }

  // Filter complaints
  const filteredComplaints = complaints.filter((c) => {
    // If logged in as standard department officer, restrict to their department
    if (session && session.role === "admin") {
      const officerDept = session.name.split(" - ")[1];
      if (officerDept && c.department !== officerDept) {
        return false;
      }
    }

    const matchesSearch =
      c.trackingId.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.rawText.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.department.toLowerCase().includes(searchQuery.toLowerCase());

    // Lock department filter if logged in as officer
    let lockedDeptFilter = deptFilter;
    if (session && session.role === "admin") {
      const officerDept = session.name.split(" - ")[1];
      if (officerDept) lockedDeptFilter = officerDept;
    }

    const matchesDept =
      lockedDeptFilter === "all" ||
      c.department.toLowerCase().includes(lockedDeptFilter.toLowerCase()) ||
      c.department === lockedDeptFilter;

    const matchesPriority = priorityFilter === "all" || c.priority === priorityFilter;

    return matchesSearch && matchesDept && matchesPriority;
  });
  if (!authed) {
    return (
      <div className="min-h-[85vh] flex flex-col items-center justify-center bg-slate-900 text-white">
        <RefreshCw className="h-8 w-8 animate-spin text-amber-500 mb-4" />
        <p className="text-sm font-semibold text-slate-400">Verifying authorization, please wait...</p>
      </div>
    );
  }

  // Determine officer department if logged in as officer
  const isOfficer = session?.role === "admin";
  const officerDept = isOfficer ? session?.name.split(" - ")[1] : null;

  return (
    <div className="mx-auto max-w-[1400px] px-4 py-6">
      {/* Title Header */}
      <div className="flex items-center justify-between border-b border-[var(--border)] pb-4">
        <div>
          <h1 className="text-3xl font-extrabold text-[var(--ashoka)]">
            {isOfficer ? "Officer Grievance Command Center" : "Super Admin Command Center"}
          </h1>
          <p className="text-sm text-[var(--muted)] mt-1">
            {isOfficer
              ? `Logged in as Officer for ${officerDept}`
              : "Watch and audit all department grievances and system agent logs"}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            size="md"
            onClick={load}
            disabled={loading}
            className="flex items-center gap-1.5 min-h-[36px] py-1 px-3 text-sm"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </Button>
          <Button
            variant="ghost"
            size="md"
            onClick={signOut}
            className="text-red-600 hover:text-red-700 hover:bg-red-50 min-h-[36px] py-1 px-3 text-sm"
          >
            Sign out
          </Button>
        </div>
      </div>

      {/* Super Admin Tabs */}
      <div className="mt-4 flex border-b border-[var(--border)] gap-2">
        <button
          onClick={() => setActiveTab("board")}
          className={`px-4 py-2 text-sm font-bold border-b-2 transition-colors flex items-center gap-1.5 ${
            activeTab === "board"
              ? "border-[var(--ashoka)] text-[var(--ashoka)] font-extrabold"
              : "border-transparent text-[var(--muted)] hover:text-[var(--ink)]"
          }`}
        >
          <LayoutDashboard className="h-4 w-4" />
          Grievance Kanban Board
        </button>
        <button
          onClick={() => setActiveTab("map")}
          className={`px-4 py-2 text-sm font-bold border-b-2 transition-colors flex items-center gap-1.5 ${
            activeTab === "map"
              ? "border-[var(--ashoka)] text-[var(--ashoka)] font-extrabold"
              : "border-transparent text-[var(--muted)] hover:text-[var(--ink)]"
          }`}
        >
          <Map className="h-4 w-4" />
          Grievance Location Map
        </button>
        {!isOfficer && (
          <>
            <button
              onClick={() => setActiveTab("logs")}
              className={`px-4 py-2 text-sm font-bold border-b-2 transition-colors flex items-center gap-1.5 ${
                activeTab === "logs"
                  ? "border-[var(--ashoka)] text-[var(--ashoka)] font-extrabold"
                  : "border-transparent text-[var(--muted)] hover:text-[var(--ink)]"
              }`}
            >
              <Activity className="h-4 w-4" />
              System Activity Logs
            </button>
            <button
              onClick={() => setActiveTab("schemes")}
              className={`px-4 py-2 text-sm font-bold border-b-2 transition-colors flex items-center gap-1.5 ${
                activeTab === "schemes"
                  ? "border-[var(--ashoka)] text-[var(--ashoka)] font-extrabold"
                  : "border-transparent text-[var(--muted)] hover:text-[var(--ink)]"
              }`}
            >
              <Plus className="h-4 w-4" />
              Manage Schemes
            </button>
          </>
        )}
      </div>

      {activeTab === "logs" && !isOfficer ? (
        /* Super Admin Logs Tab View */
        <div className="mt-6 bg-white border border-[var(--border)] rounded-xl shadow-sm overflow-hidden">
          <div className="p-4 border-b border-[var(--border)] bg-slate-50 flex items-center justify-between">
            <h2 className="font-bold text-[var(--ink)]">Agent Execution Logs</h2>
            <span className="text-xs text-[var(--muted)]">Showing last 20 operations</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-[var(--border)] bg-slate-50 text-[var(--muted)] font-semibold">
                  <th className="p-4">Time</th>
                  <th className="p-4">Intent</th>
                  <th className="p-4">Routed To</th>
                  <th className="p-4">Confidence</th>
                  <th className="p-4">Latency</th>
                  <th className="p-4">Guardian Flags</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)] font-mono">
                {recentLogs.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="p-8 text-center text-[var(--muted)] font-sans">
                      No activity logs recorded yet. Interact with the chat assistant.
                    </td>
                  </tr>
                ) : (
                  recentLogs.map((log) => (
                    <tr key={log.id} className="hover:bg-slate-50/50">
                      <td className="p-4 text-xs font-sans">
                        {new Date(log.at).toLocaleTimeString("en-IN")}
                      </td>
                      <td className="p-4">
                        <span className="bg-blue-50 text-blue-700 px-2 py-0.5 rounded text-xs font-bold font-sans">
                          {log.supervisorIntent}
                        </span>
                      </td>
                      <td className="p-4 font-bold text-slate-700 capitalize font-sans">
                        {log.routedTo}
                      </td>
                      <td className="p-4">
                        <span className={`font-bold ${log.confidence >= 0.7 ? "text-emerald-600" : "text-amber-600"}`}>
                          {(log.confidence * 100).toFixed(0)}%
                        </span>
                      </td>
                      <td className="p-4 font-sans text-xs">
                        {log.totalMs}ms
                      </td>
                      <td className="p-4 font-sans">
                        {log.guardianFlags && log.guardianFlags.length > 0 ? (
                          <div className="flex gap-1 flex-wrap">
                            {log.guardianFlags.map((flag: string) => (
                              <span key={flag} className="bg-amber-50 text-amber-800 text-[10px] px-1.5 py-0.5 rounded font-medium border border-amber-200">
                                {flag}
                              </span>
                            ))}
                          </div>
                        ) : (
                          <span className="text-emerald-600 text-xs flex items-center gap-1 font-sans">
                            ✓ Clear
                          </span>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : activeTab === "map" ? (
        <div className="mt-6 bg-white border border-[var(--border)] rounded-xl shadow-sm p-5">
          <div className="pb-3 border-b border-[var(--border)] mb-4 flex items-center justify-between">
            <div>
              <h2 className="font-bold text-slate-800 text-lg">Grievance Distribution Map</h2>
              <p className="text-xs text-[var(--muted)] mt-0.5">Visualizing all reported civic grievances on an interactive map</p>
            </div>
            <span className="text-xs font-mono font-semibold bg-slate-100 text-slate-700 px-2 py-1 rounded">
              {filteredComplaints.filter(c => c.geo).length} geolocated cases
            </span>
          </div>
          <GrievanceMap
            complaints={filteredComplaints}
            height="550px"
            onComplaintClick={(c) => setSelectedComplaint(c)}
            selectedComplaintId={selectedComplaint?.trackingId}
          />
        </div>
      ) : activeTab === "schemes" && !isOfficer ? (
        <SchemesManagement />
      ) : (
        <>
          {/* Analytics stats */}
          {analytics && (
            <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
              <StatCard
                label="Total Grievances"
                value={isOfficer ? filteredComplaints.length : analytics.total}
                icon={<Clock className="h-6 w-6 text-indigo-500" />}
                color="border-l-indigo-500"
              />
              <StatCard
                label="Escalated / Past SLA"
                value={isOfficer ? filteredComplaints.filter(c => c.status === "escalated").length : (analytics.byStatus.escalated ?? 0)}
                icon={<AlertTriangle className="h-6 w-6 text-red-500" />}
                color="border-l-red-500"
              />
              <StatCard
                label="Resolved Cases"
                value={isOfficer ? filteredComplaints.filter(c => c.status === "resolved").length : (analytics.byStatus.resolved ?? 0)}
                icon={<CheckCircle2 className="h-6 w-6 text-emerald-500" />}
                color="border-l-emerald-500"
              />
              <StatCard
                label="Critical Priority"
                value={isOfficer ? filteredComplaints.filter(c => c.priority === "critical").length : (analytics.byPriority.critical ?? 0)}
                icon={<ShieldAlert className="h-6 w-6 text-amber-600" />}
                color="border-l-amber-600"
              />
            </div>
          )}

          {/* Search & Filters Controls */}
          <div className="mt-6 flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between bg-white p-4 rounded-xl border border-[var(--border)] shadow-sm">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--muted)]" />
              <input
                type="text"
                placeholder="Search by ID, keyword, or department..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-4 py-2 border border-[var(--border)] rounded-lg text-sm bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[var(--ashoka)]"
              />
            </div>

            <div className="flex flex-wrap gap-2.5">
              <div className="flex items-center gap-1.5 border border-[var(--border)] rounded-lg px-2.5 py-1.5 bg-slate-50 text-sm">
                <Filter className="h-4 w-4 text-[var(--muted)]" />
                <select
                  value={isOfficer ? (officerDept || "") : deptFilter}
                  onChange={(e) => !isOfficer && setDeptFilter(e.target.value)}
                  disabled={isOfficer}
                  className="bg-transparent focus:outline-none font-medium cursor-pointer disabled:cursor-not-allowed text-sm"
                >
                  {isOfficer ? (
                    <option value={officerDept || ""}>{officerDept}</option>
                  ) : (
                    <>
                      <option value="all">All Departments</option>
                      {DEPARTMENTS.map((d) => (
                        <option key={d.id} value={d.name}>
                          {d.name}
                        </option>
                      ))}
                    </>
                  )}
                </select>
              </div>

              <div className="flex items-center gap-1.5 border border-[var(--border)] rounded-lg px-2.5 py-1.5 bg-slate-50 text-sm">
                <Filter className="h-4 w-4 text-[var(--muted)]" />
                <select
                  value={priorityFilter}
                  onChange={(e) => setPriorityFilter(e.target.value)}
                  className="bg-transparent focus:outline-none font-medium cursor-pointer text-sm"
                >
                  <option value="all">All Priorities</option>
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                  <option value="critical">Critical</option>
                </select>
              </div>
            </div>
          </div>

          {/* Kanban Board columns */}
          <div className="mt-6 flex flex-row gap-4 overflow-x-auto pb-6 select-none items-start">
            {COLUMNS.map((col) => {
              const colComplaints = filteredComplaints.filter((c) => c.status === col.id);
              return (
                <div
                  key={col.id}
                  className={`flex-1 min-w-[280px] md:min-w-[300px] max-w-[360px] rounded-xl border ${col.borderColor} ${col.bgColor} p-3.5 flex flex-col max-h-[70vh]`}
                >
                  {/* Column Header */}
                  <div className="flex items-center justify-between pb-3 border-b border-black/5 mb-3">
                    <div className="flex items-center gap-2">
                      <span className={`h-2.5 w-2.5 rounded-full ${col.dotColor}`} />
                      <span className="font-bold text-[var(--ink)] text-sm">{col.label}</span>
                    </div>
                    <Badge tone="neutral" className="px-2 py-0.5 text-xs font-semibold">
                      {colComplaints.length}
                    </Badge>
                  </div>

                  {/* Cards Container */}
                  <div className="flex-1 overflow-y-auto space-y-3 pr-1 scrollbar-thin">
                    {colComplaints.length === 0 ? (
                      <div className="h-28 flex flex-col items-center justify-center border border-dashed border-black/10 rounded-xl text-[var(--muted)] text-xs p-4 text-center">
                        No complaints in this queue
                      </div>
                    ) : (
                      colComplaints.map((c) => {
                        const sla = slaStatus(c.slaDueAt);
                        const leftBorderColor =
                          c.priority === "critical"
                            ? "border-l-red-600"
                            : c.priority === "high"
                            ? "border-l-amber-500"
                            : "border-l-slate-300";

                        return (
                          <div
                            key={c.trackingId}
                            className={`bg-white border border-[var(--border)] border-l-4 ${leftBorderColor} rounded-xl p-3.5 shadow-sm transition-all duration-200 hover:shadow-md hover:-translate-y-0.5 cursor-pointer relative group`}
                            onClick={() => setSelectedComplaint(c)}
                          >
                            {/* Card Header */}
                            <div className="flex justify-between items-start gap-1">
                              <span className="text-xs font-mono font-bold tracking-wider text-[var(--ashoka)] bg-blue-50 px-2 py-0.5 rounded">
                                {c.trackingId}
                              </span>
                              <div className="flex items-center gap-1">
                                <span
                                  className={`text-[10px] font-bold uppercase px-1.5 py-0.5 rounded ${
                                    c.priority === "critical"
                                      ? "bg-red-100 text-red-700"
                                      : c.priority === "high"
                                      ? "bg-amber-100 text-amber-700"
                                      : "bg-slate-100 text-slate-700"
                                  }`}
                                >
                                  {c.priority}
                                </span>
                                {c.mediaUrl && <ImageIcon className="h-3.5 w-3.5 text-slate-400" />}
                              </div>
                            </div>

                            {/* Card Department */}
                            <div className="text-xs font-semibold text-slate-700 mt-2">
                              {c.department}
                            </div>

                            {/* Card Text */}
                            <p className="text-xs text-[var(--muted)] line-clamp-3 mt-1.5 break-words font-sans">
                              {c.rawText}
                            </p>

                            {/* Card Meta / SLA */}
                            <div className="flex justify-between items-center mt-3 pt-2.5 border-t border-slate-50 text-[10px] text-[var(--muted)]">
                              <span className="flex items-center gap-0.5">
                                <Calendar className="h-3 w-3" />
                                {timeAgo(c.createdAt)}
                              </span>

                              <span
                                className={`font-semibold flex items-center gap-0.5 px-1.5 py-0.5 rounded ${
                                  sla.overdue
                                    ? "bg-red-50 text-red-600 font-bold"
                                    : "bg-slate-100 text-slate-700"
                                }`}
                              >
                                <Clock className="h-2.5 w-2.5" />
                                {sla.text}
                              </span>
                            </div>

                            {/* Hover quick transitions */}
                            <div
                              className="absolute bottom-2 right-2 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity duration-150 bg-white pl-2"
                              onClick={(e) => e.stopPropagation()} // don't open modal
                            >
                              <QuickActionButtons
                                status={c.status}
                                trackingId={c.trackingId}
                                onTransition={transitionStatus}
                              />
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}

      {/* Detail & Action Modal */}
      {selectedComplaint && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-white rounded-2xl border border-[var(--border)] shadow-xl w-full max-w-[850px] max-h-[90vh] overflow-hidden flex flex-col animate-in fade-in zoom-in-95 duration-200">
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-[var(--border)] px-6 py-4 bg-slate-50">
              <div className="flex items-center gap-3">
                <h3 className="text-lg font-mono font-bold tracking-wider text-[var(--ashoka)]">
                  Grievance {selectedComplaint.trackingId}
                </h3>
                <StatusBadge status={selectedComplaint.status} />
              </div>
              <button
                type="button"
                onClick={() => {
                  setSelectedComplaint(null);
                  setCustomNote("");
                }}
                className="text-[var(--muted)] hover:text-black rounded-lg p-1.5 hover:bg-black/5"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="flex-1 overflow-y-auto p-6 grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Left Side: Details & Image */}
              <div className="space-y-4">
                <div>
                  <h4 className="text-xs uppercase font-bold text-slate-400 tracking-wider">Department / Category</h4>
                  <p className="text-sm font-semibold text-slate-700 mt-1">
                    {selectedComplaint.department} / {selectedComplaint.category}
                  </p>
                </div>

                <div>
                  <h4 className="text-xs uppercase font-bold text-slate-400 tracking-wider">Priority / SLA Due</h4>
                  <div className="flex items-center gap-2 mt-1.5">
                    <span
                      className={`text-xs font-bold uppercase px-2 py-0.5 rounded ${
                        selectedComplaint.priority === "critical"
                          ? "bg-red-100 text-red-700"
                          : selectedComplaint.priority === "high"
                          ? "bg-amber-100 text-amber-700"
                          : "bg-slate-100 text-slate-700"
                      }`}
                    >
                      {selectedComplaint.priority} Priority
                    </span>
                    <span className="text-xs text-[var(--muted)]">
                      SLA: {new Date(selectedComplaint.slaDueAt).toLocaleDateString("en-IN")} (
                      {slaStatus(selectedComplaint.slaDueAt).text})
                    </span>
                  </div>
                </div>

                {selectedComplaint.severityFromVision && (
                  <div>
                    <h4 className="text-xs uppercase font-bold text-slate-400 tracking-wider">AI Vision Assessment</h4>
                    <p className="text-sm font-semibold text-rose-600 mt-1">
                      Severity: {selectedComplaint.severityFromVision}
                    </p>
                  </div>
                )}

                {selectedComplaint.nagarSevakName && (
                  <div className="bg-blue-50/50 rounded-xl p-3 border border-blue-100/60 mt-3 space-y-1.5">
                    <h4 className="text-xs uppercase font-bold text-slate-500 tracking-wider flex items-center gap-1">
                      <User className="h-3.5 w-3.5 text-blue-600" />
                      Assigned Ward Representative (Nagar Sevak)
                    </h4>
                    <div className="text-sm font-bold text-slate-800">
                      {selectedComplaint.nagarSevakName}
                    </div>
                    <div className="text-xs text-slate-600 font-mono">
                      Phone: {selectedComplaint.nagarSevakPhone}
                    </div>
                    <div className="text-xs flex items-center gap-1.5">
                      <span className="font-semibold text-slate-600">SMS Notification:</span>
                      {selectedComplaint.nagarSevakMessageStatus === "sent" ? (
                        <span className="bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded text-[10px] font-bold">
                          ✓ Dispatched
                        </span>
                      ) : selectedComplaint.nagarSevakMessageStatus === "failed" ? (
                        <span className="bg-rose-100 text-rose-800 px-2 py-0.5 rounded text-[10px] font-bold">
                          ✗ Failed
                        </span>
                      ) : (
                        <span className="bg-slate-100 text-slate-800 px-2 py-0.5 rounded text-[10px] font-bold">
                          N/A
                        </span>
                      )}
                    </div>
                  </div>
                )}

                <div>
                  <h4 className="text-xs uppercase font-bold text-slate-400 tracking-wider">Citizen Statement</h4>
                  <div className="mt-1 bg-slate-50 border border-slate-100 rounded-xl p-4 text-sm text-slate-700 italic break-words leading-relaxed">
                    &quot;{selectedComplaint.rawText}&quot;
                  </div>
                </div>

                {selectedComplaint.address && (
                  <div>
                    <h4 className="text-xs uppercase font-bold text-slate-400 tracking-wider">Physical Address</h4>
                    <p className="text-sm text-slate-700 mt-1 flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5 text-[var(--saffron)] shrink-0" />
                      {selectedComplaint.address}
                    </p>
                  </div>
                )}

                {selectedComplaint.geo && (
                  <div>
                    <h4 className="text-xs uppercase font-bold text-slate-400 tracking-wider">Location coordinates</h4>
                    <p className="text-xs font-mono text-[var(--muted)] flex items-center gap-1 mt-1">
                      <MapPin className="h-3.5 w-3.5 text-red-500" />
                      Latitude: {selectedComplaint.geo.lat.toFixed(6)}, Longitude: {selectedComplaint.geo.lng.toFixed(6)}
                    </p>
                    <div className="mt-2 rounded-lg overflow-hidden border border-[var(--border)]">
                      <iframe
                        src={`https://www.openstreetmap.org/export/embed.html?bbox=${selectedComplaint.geo.lng - 0.005}%2C${selectedComplaint.geo.lat - 0.005}%2C${selectedComplaint.geo.lng + 0.005}%2C${selectedComplaint.geo.lat + 0.005}&layer=mapnik&marker=${selectedComplaint.geo.lat}%2C${selectedComplaint.geo.lng}`}
                        width="100%"
                        height="160"
                        className="border-0"
                        title="OpenStreetMap"
                      />
                    </div>
                  </div>
                )}

                {selectedComplaint.mediaUrl && (
                  <div>
                    <h4 className="text-xs uppercase font-bold text-slate-400 tracking-wider mb-2">Complaint Photo</h4>
                    <a
                      href={selectedComplaint.mediaUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="block overflow-hidden rounded-xl border border-[var(--border)] hover:opacity-95 transition-opacity"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={selectedComplaint.mediaUrl}
                        alt="Civic issue photo"
                        className="w-full max-h-[220px] object-cover"
                      />
                    </a>
                  </div>
                )}
              </div>

              {/* Right Side: Timeline & Update Action */}
              <div className="flex flex-col h-full justify-between">
                <div>
                  <h4 className="text-xs uppercase font-bold text-slate-400 tracking-wider mb-3">Audit Timeline</h4>
                  <div className="max-h-[250px] overflow-y-auto pr-1">
                    <ComplaintTimeline complaint={selectedComplaint} />
                  </div>
                </div>

                {/* Transition Actions Area */}
                <div className="border-t border-[var(--border)] pt-4 mt-6">
                  <h4 className="text-xs uppercase font-bold text-slate-400 tracking-wider mb-2">Officer Action</h4>
                  <div className="space-y-3">
                    <textarea
                      placeholder="Add an internal log note or resolution comment here..."
                      value={customNote}
                      onChange={(e) => setCustomNote(e.target.value)}
                      className="w-full border border-[var(--border)] rounded-xl p-3 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--ashoka)] h-20 resize-none"
                    />

                    <div className="flex gap-2">
                      {selectedComplaint.status !== "acknowledged" && selectedComplaint.status !== "resolved" && (
                        <Button
                          disabled={actionLoading}
                          onClick={() =>
                            transitionStatus(
                              selectedComplaint.trackingId,
                              "acknowledged",
                              customNote || "Grievance acknowledged by official."
                            )
                          }
                          className="flex-1 text-xs"
                          variant="secondary"
                        >
                          Acknowledge
                        </Button>
                      )}

                      {selectedComplaint.status !== "in_progress" && selectedComplaint.status !== "resolved" && (
                        <Button
                          disabled={actionLoading}
                          onClick={() =>
                            transitionStatus(
                              selectedComplaint.trackingId,
                              "in_progress",
                              customNote || "Investigation and work started."
                            )
                          }
                          className="flex-1 text-xs"
                        >
                          Start Work
                        </Button>
                      )}

                      {selectedComplaint.status !== "escalated" && selectedComplaint.status !== "resolved" && (
                        <Button
                          disabled={actionLoading}
                          onClick={() =>
                            transitionStatus(
                              selectedComplaint.trackingId,
                              "escalated",
                              customNote || "Grievance escalated for higher review."
                            )
                          }
                          className="flex-1 text-xs"
                          variant="outline"
                        >
                          Escalate
                        </Button>
                      )}

                      {selectedComplaint.status !== "resolved" && (
                        <Button
                          disabled={actionLoading}
                          onClick={() =>
                            transitionStatus(
                              selectedComplaint.trackingId,
                              "resolved",
                              customNote || "Issue resolved and citizen notified."
                            )
                          }
                          className="flex-1 text-xs bg-emerald-600 hover:bg-emerald-700 text-white border-none"
                        >
                          Resolve
                        </Button>
                      )}

                      {selectedComplaint.status === "resolved" && (
                        <Button
                          disabled={actionLoading}
                          onClick={() =>
                            transitionStatus(
                              selectedComplaint.trackingId,
                              "filed",
                              customNote || "Grievance reopened by officer."
                            )
                          }
                          className="w-full text-xs"
                          variant="outline"
                        >
                          Reopen Grievance
                        </Button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function StatCard({
  label,
  value,
  icon,
  color,
}: {
  label: string;
  value: number;
  icon: React.ReactNode;
  color: string;
}) {
  return (
    <Card className={`border-l-4 ${color} flex items-center justify-between p-4 shadow-sm`}>
      <div>
        <div className="text-sm font-semibold text-[var(--muted)]">{label}</div>
        <div className="tabular text-3xl font-extrabold text-[var(--ink)] mt-1">{value}</div>
      </div>
      <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-100">{icon}</div>
    </Card>
  );
}

function QuickActionButtons({
  status,
  trackingId,
  onTransition,
}: {
  status: ComplaintStatus;
  trackingId: string;
  onTransition: (id: string, s: ComplaintStatus) => Promise<void>;
}) {
  const btnCls =
    "p-1 bg-white hover:bg-slate-100 border border-slate-200 rounded shadow-sm text-slate-600 hover:text-slate-900 transition-colors flex items-center justify-center";

  switch (status) {
    case "filed":
      return (
        <div className="flex gap-1.5">
          <button
            title="Acknowledge"
            onClick={() => void onTransition(trackingId, "acknowledged")}
            className={btnCls}
          >
            <CheckCircle2 className="h-3.5 w-3.5 text-blue-500" />
          </button>
          <button
            title="Start Work"
            onClick={() => void onTransition(trackingId, "in_progress")}
            className={btnCls}
          >
            <ArrowRight className="h-3.5 w-3.5 text-amber-500" />
          </button>
        </div>
      );
    case "acknowledged":
      return (
        <div className="flex gap-1.5">
          <button
            title="Start Work"
            onClick={() => void onTransition(trackingId, "in_progress")}
            className={btnCls}
          >
            <ArrowRight className="h-3.5 w-3.5 text-indigo-500" />
          </button>
          <button
            title="Resolve"
            onClick={() => void onTransition(trackingId, "resolved")}
            className={btnCls}
          >
            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
          </button>
        </div>
      );
    case "in_progress":
      return (
        <div className="flex gap-1.5">
          <button
            title="Escalate"
            onClick={() => void onTransition(trackingId, "escalated")}
            className={btnCls}
          >
            <AlertTriangle className="h-3.5 w-3.5 text-rose-500" />
          </button>
          <button
            title="Resolve"
            onClick={() => void onTransition(trackingId, "resolved")}
            className={btnCls}
          >
            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
          </button>
        </div>
      );
    case "escalated":
      return (
        <div className="flex gap-1.5">
          <button
            title="Re-acknowledge"
            onClick={() => void onTransition(trackingId, "acknowledged")}
            className={btnCls}
          >
            <ArrowLeft className="h-3.5 w-3.5 text-slate-400" />
          </button>
          <button
            title="Resolve"
            onClick={() => void onTransition(trackingId, "resolved")}
            className={btnCls}
          >
            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
          </button>
        </div>
      );
    case "resolved":
      return (
        <button
          title="Reopen case"
          onClick={() => void onTransition(trackingId, "filed")}
          className={btnCls}
        >
          <RefreshCw className="h-3.5 w-3.5 text-blue-500" />
        </button>
      );
    default:
      return null;
  }
}

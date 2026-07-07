"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Card, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { DEPARTMENTS } from "@/lib/routing";
import { Shield, ShieldAlert, UserCheck, Lock, Activity, ArrowRight } from "lucide-react";

export default function AdminLoginPage() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<"officer" | "super">("officer");
  const [selectedDept, setSelectedDept] = useState(DEPARTMENTS[0]!.name);
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleOfficerLogin(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const res = await fetch("/api/auth/demo", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role: "admin", name: `Officer - ${selectedDept}` }),
      });

      if (res.ok) {
        router.push("/admin");
        router.refresh();
      } else {
        setError("Officer authentication failed.");
      }
    } catch {
      setError("An error occurred during authentication.");
    } finally {
      setLoading(false);
    }
  }

  async function handleSuperAdminLogin(e: React.FormEvent) {
    e.preventDefault();
    if (password !== "admin123" && password.trim() !== "") {
      setError("Incorrect administrator credentials. Use 'admin123' or leave blank.");
      return;
    }
    setError("");
    setLoading(true);

    try {
      const res = await fetch("/api/auth/demo", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role: "super-admin", name: "Super Admin" }),
      });

      if (res.ok) {
        router.push("/admin");
        router.refresh();
      } else {
        setError("Super Admin authentication failed.");
      }
    } catch {
      setError("An error occurred during authentication.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-[85vh] flex flex-col justify-center items-center px-4 bg-slate-900 text-white py-12">
      <div className="w-full max-w-[480px] space-y-6">
        <div className="text-center space-y-2">
          <div className="inline-flex h-14 w-14 items-center justify-center rounded-full bg-amber-500/10 border border-amber-500/20 text-amber-500 mb-2">
            <Shield className="h-7 w-7" />
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight text-white">SETU Security Gate</h1>
          <p className="text-sm text-slate-400">Officer and Administrator Command Panel Access</p>
        </div>

        <Card className="p-8 border border-slate-800 bg-slate-950/80 shadow-2xl relative overflow-hidden text-slate-100">
          <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-amber-500 via-orange-500 to-amber-600" />
          
          {/* Tab Switcher */}
          <div className="flex bg-slate-900 p-1 rounded-lg border border-slate-800 mb-6">
            <button
              onClick={() => {
                setActiveTab("officer");
                setError("");
              }}
              className={`flex-1 flex items-center justify-center gap-2 py-2.5 text-xs font-bold rounded-md transition-all cursor-pointer ${
                activeTab === "officer"
                  ? "bg-slate-800 text-white shadow-sm"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              <UserCheck className="h-4 w-4" />
              Officer Access
            </button>
            <button
              onClick={() => {
                setActiveTab("super");
                setError("");
              }}
              className={`flex-1 flex items-center justify-center gap-2 py-2.5 text-xs font-bold rounded-md transition-all cursor-pointer ${
                activeTab === "super"
                  ? "bg-amber-500/20 text-amber-300 shadow-sm border border-amber-500/30"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              <ShieldAlert className="h-4 w-4" />
              Super Admin
            </button>
          </div>

          {activeTab === "officer" ? (
            <form onSubmit={handleOfficerLogin} className="space-y-5">
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-400 uppercase tracking-wider block">
                  Select Department
                </label>
                <select
                  value={selectedDept}
                  onChange={(e) => setSelectedDept(e.target.value)}
                  className="w-full min-h-[46px] px-3 border border-slate-800 rounded-lg bg-slate-900 focus:bg-slate-800 text-slate-200 text-sm font-medium focus:ring-1 focus:ring-amber-500 focus:outline-none"
                >
                  {DEPARTMENTS.map((d) => (
                    <option key={d.id} value={d.name}>
                      {d.name}
                    </option>
                  ))}
                </select>
              </div>

              {error && <p className="text-xs font-semibold text-rose-400">{error}</p>}

              <Button type="submit" size="lg" className="w-full h-11 text-xs font-bold bg-slate-800 hover:bg-slate-700 text-white border border-slate-700 mt-2" disabled={loading}>
                {loading ? "Authenticating..." : "Sign in to Dashboard"}
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </form>
          ) : (
            <form onSubmit={handleSuperAdminLogin} className="space-y-5">
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-400 uppercase tracking-wider block flex items-center gap-1.5">
                  <Lock className="h-3.5 w-3.5 text-amber-500" /> Administrative Passkey
                </label>
                <input
                  type="password"
                  placeholder="Enter administrator passkey (admin123)"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full min-h-[46px] px-3 border border-slate-800 rounded-lg bg-slate-900 focus:bg-slate-800 text-slate-200 text-sm font-medium focus:ring-1 focus:ring-amber-500 focus:outline-none"
                />
              </div>

              {error && <p className="text-xs font-semibold text-rose-400">{error}</p>}

              <Button type="submit" size="lg" className="w-full h-11 text-xs font-bold bg-gradient-to-r from-amber-600 to-amber-700 hover:from-amber-700 hover:to-amber-800 text-white border-none mt-2" disabled={loading}>
                {loading ? "Verifying Keys..." : "Access Administrator Suite"}
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </form>
          )}
        </Card>

        <div className="flex justify-between text-xs text-slate-500 px-2">
          <span>Environment: Production Demo</span>
          <span className="flex items-center gap-1 text-emerald-500">
            <Activity className="h-3 w-3 animate-pulse" /> Live Status
          </span>
        </div>
      </div>
    </div>
  );
}

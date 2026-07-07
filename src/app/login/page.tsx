"use client";

import { useState, ChangeEvent } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "@/store/session";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Phone, ShieldCheck, User, Sparkles, ArrowRight } from "lucide-react";

const PERSONAS = [
  {
    name: "Ramesh Kumar",
    phone: "9876543210",
    profile: {
      age: 45,
      gender: "male" as const,
      annualIncome: 55000,
      occupation: "Farmer",
      state: "Uttar Pradesh",
      category: "obc" as const,
      disabilities: [],
    },
    description: "Smallholder farmer from UP, looking for agricultural and housing subsidies.",
  },
  {
    name: "Priya Patil",
    phone: "8888877777",
    profile: {
      age: 20,
      gender: "female" as const,
      annualIncome: 120000,
      occupation: "Student",
      state: "Maharashtra",
      category: "general" as const,
      disabilities: [],
    },
    description: "College student from Maharashtra, eligible for educational scholarships.",
  },
  {
    name: "Sunita Devi",
    phone: "9998887776",
    profile: {
      age: 62,
      gender: "female" as const,
      annualIncome: 24000,
      occupation: "Unemployed",
      state: "Bihar",
      category: "sc" as const,
      disabilities: [],
    },
    description: "Widow from Bihar, qualifying for social welfare pension schemes.",
  },
];

export default function CitizenLoginPage() {
  const router = useRouter();
  const { setProfile, setUser } = useSession();
  const [phone, setPhone] = useState("");
  const [name, setName] = useState("");
  const [step, setStep] = useState<"credentials" | "otp">("credentials");
  const [otp, setOtp] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSendOtp(e: React.FormEvent) {
    e.preventDefault();
    if (!phone || phone.length < 10) {
      setError("Please enter a valid 10-digit mobile number.");
      return;
    }
    if (!name.trim()) {
      setError("Please enter your name.");
      return;
    }
    setError("");
    setLoading(true);
    // Simulate API delay
    setTimeout(() => {
      setLoading(false);
      setStep("otp");
    }, 800);
  }

  async function handleVerifyOtp(e: React.FormEvent) {
    e.preventDefault();
    if (otp !== "1234" && otp.length !== 4) {
      setError("Invalid OTP. Enter '1234' for demo.");
      return;
    }
    setError("");
    setLoading(true);

    try {
      const res = await fetch("/api/auth/demo", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role: "citizen", name }),
      });

      if (res.ok) {
        // Logged in successfully
        setUser(phone, name, "citizen");
        setProfile({ age: 30, gender: "unspecified", state: "Delhi" }); // default blank state
        router.push("/");
        router.refresh();
      } else {
        setError("Sign-in failed.");
      }
    } catch {
      setError("An error occurred during verification.");
    } finally {
      setLoading(false);
    }
  }

  async function loginAsPersona(persona: typeof PERSONAS[number]) {
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/demo", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role: "citizen", name: persona.name }),
      });

      if (res.ok) {
        setUser(persona.phone, persona.name, "citizen");
        setProfile(persona.profile);
        router.push("/");
        router.refresh();
      } else {
        setError("Persona login failed.");
      }
    } catch {
      setError("An error occurred.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-[1040px] px-4 py-12">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
        {/* Left Side: Brand & Visuals */}
        <div className="space-y-6">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-orange-100/60 border border-orange-200/50">
            <Sparkles className="h-4 w-4 text-[var(--saffron-strong)]" />
            <span className="text-xs font-semibold text-[var(--saffron-strong)]">SECURE CIVIC PORTAL</span>
          </div>
          <h1 className="text-4xl font-extrabold text-[var(--ashoka)] tracking-tight">
            Namaste & Welcome to SETU
          </h1>
          <p className="text-lg text-[var(--muted)] leading-relaxed">
            Log in to discover government welfare schemes, get document assistance, and file complaints. Your profile details remain secure on your device.
          </p>
          
          <div className="border-t border-[var(--border)] pt-6 space-y-4">
            <h3 className="text-sm font-bold text-slate-500 uppercase tracking-wider">Quick Demo Personas</h3>
            <div className="grid grid-cols-1 gap-3">
              {PERSONAS.map((p) => (
                <button
                  key={p.name}
                  onClick={() => loginAsPersona(p)}
                  className="flex items-start text-left gap-3 p-3 rounded-xl border border-[var(--border)] hover:border-[var(--saffron)] bg-white hover:bg-orange-50/10 transition cursor-pointer"
                >
                  <div className="flex h-8 w-8 items-center justify-center rounded-full bg-orange-100 text-[var(--saffron-strong)] font-bold text-sm">
                    {p.name[0]}
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-slate-800">{p.name}</h4>
                    <p className="text-xs text-slate-500">{p.description}</p>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Right Side: Login Card */}
        <Card className="p-8 border border-[var(--border)] shadow-xl relative overflow-hidden bg-[var(--surface)]">
          <div className="absolute top-0 left-0 w-full h-1.5 bg-gradient-to-r from-[var(--saffron)] via-white to-emerald-500" />
          
          {step === "credentials" ? (
            <form onSubmit={handleSendOtp} className="space-y-5">
              <div className="text-center pb-2">
                <h2 className="text-2xl font-bold text-[var(--ink)]">Citizen Login</h2>
                <p className="text-xs text-[var(--muted)] mt-1">Enter your details to receive a 4-digit verification code</p>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
                  <User className="h-3.5 w-3.5" /> Full Name
                </label>
                <Input
                  type="text"
                  placeholder="Enter your full name"
                  value={name}
                  onChange={(e: ChangeEvent<HTMLInputElement>) => setName(e.target.value)}
                  className="rounded-lg h-11 border-[var(--border)]"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
                  <Phone className="h-3.5 w-3.5" /> Mobile Number
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-2.5 text-slate-400 text-sm font-medium">+91</span>
                  <Input
                    type="tel"
                    placeholder="Enter 10-digit mobile number"
                    value={phone}
                    onChange={(e: ChangeEvent<HTMLInputElement>) => setPhone(e.target.value.replace(/\D/g, "").slice(0, 10))}
                    className="pl-12 rounded-lg h-11 border-[var(--border)]"
                    required
                  />
                </div>
              </div>

              {error && <p className="text-xs font-medium text-[var(--danger)]">{error}</p>}

              <Button type="submit" size="lg" className="w-full h-11 text-sm font-semibold mt-4" disabled={loading}>
                {loading ? "Sending OTP..." : "Get OTP Code"}
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </form>
          ) : (
            <form onSubmit={handleVerifyOtp} className="space-y-5">
              <div className="text-center pb-2">
                <div className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-orange-100 text-[var(--saffron-strong)] mb-2">
                  <ShieldCheck className="h-6 w-6" />
                </div>
                <h2 className="text-2xl font-bold text-[var(--ink)]">Enter Verification Code</h2>
                <p className="text-xs text-[var(--muted)] mt-1">We sent a verification code to +91 {phone}</p>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block text-center">
                  Verification Code (OTP)
                </label>
                <Input
                  type="text"
                  placeholder="Enter 4-digit code (Use 1234)"
                  value={otp}
                  onChange={(e: ChangeEvent<HTMLInputElement>) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 4))}
                  className="rounded-lg h-11 text-center tracking-widest text-lg font-bold border-[var(--border)]"
                  required
                />
              </div>

              {error && <p className="text-xs font-medium text-[var(--danger)] text-center">{error}</p>}

              <div className="flex gap-2.5 mt-4">
                <Button type="button" variant="outline" className="w-1/3 h-11 text-xs" onClick={() => setStep("credentials")} disabled={loading}>
                  Back
                </Button>
                <Button type="submit" className="w-2/3 h-11 text-sm font-semibold" disabled={loading}>
                  {loading ? "Verifying..." : "Verify & Log In"}
                </Button>
              </div>

              <p className="text-[10px] text-center text-slate-400 mt-2">
                By logging in, you agree to secure local storage of your eligibility criteria.
              </p>
            </form>
          )}
        </Card>
      </div>
    </div>
  );
}

"use client";

import { useState } from "react";
import { Mic } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useSession } from "@/store/session";
import { useVoice } from "@/hooks/useVoice";
import { t } from "@/lib/i18n";
import type { UserProfile } from "@/lib/types";

const STATES = [
  "Maharashtra", "Tamil Nadu", "Delhi", "Uttar Pradesh", "Bihar", "Karnataka",
  "West Bengal", "Gujarat", "Rajasthan", "Madhya Pradesh", "Kerala", "Punjab",
];

/** Best-effort extraction from one spoken sentence (guided voice fill essence). */
function parseSpokenProfile(text: string): Partial<UserProfile> {
  const out: Partial<UserProfile> = {};
  const age = text.match(/\b(\d{1,3})\s*(years|saal|साल|year old)?\b/);
  if (age && Number(age[1]) > 0 && Number(age[1]) < 120) out.age = Number(age[1]);
  const income = text.match(/\b(\d[\d,]{3,})\s*(rupees|rs|₹|income)?/i);
  if (income) out.annualIncome = Number(income[1]!.replace(/,/g, ""));
  if (/\b(farmer|kisan|किसान|खेती)\b/i.test(text)) out.occupation = "farmer";
  else if (/\b(student|chhatra|छात्र|padhai)\b/i.test(text)) out.occupation = "student";
  else if (/\b(worker|mazdoor|मजदूर|labour)\b/i.test(text)) out.occupation = "unorganized worker";
  if (/\b(female|woman|mahila|महिला|aurat|ladki)\b/i.test(text)) out.gender = "female";
  else if (/\b(male|man|purush|पुरुष|aadmi)\b/i.test(text)) out.gender = "male";
  const state = STATES.find((s) => text.toLowerCase().includes(s.toLowerCase()));
  if (state) out.state = state;
  return out;
}

export default function ProfilePage() {
  const { lang, profile, setProfile } = useSession();
  const [saved, setSaved] = useState(false);

  const { supported, listening, start } = useVoice({
    lang,
    onFinal: (text) => {
      const parsed = parseSpokenProfile(text);
      if (Object.keys(parsed).length) setProfile(parsed);
    },
  });

  function update<K extends keyof UserProfile>(key: K, value: UserProfile[K]) {
    setProfile({ [key]: value } as Partial<UserProfile>);
    setSaved(false);
  }

  return (
    <div className="mx-auto max-w-[560px] px-4 py-6">
      <h1 className="text-2xl font-bold">{t(lang, "profile.title")}</h1>
      <p className="mt-2 text-[var(--muted)]">{t(lang, "profile.hint")}</p>

      {supported && (
        <Button
          variant="secondary"
          size="lg"
          className="mt-4 w-full"
          onClick={start}
          aria-pressed={listening}
        >
          <Mic className="h-5 w-5" aria-hidden />
          {listening ? t(lang, "home.listening") : "Fill by voice"}
        </Button>
      )}

      <Card className="mt-5 space-y-4">
        <Field label={t(lang, "profile.age")}>
          <input
            type="number"
            inputMode="numeric"
            value={profile.age ?? ""}
            onChange={(e) => update("age", e.target.value ? Number(e.target.value) : undefined)}
            className={inputCls}
            data-testid="profile-age"
          />
        </Field>

        <Field label={t(lang, "profile.gender")}>
          <select
            value={profile.gender ?? ""}
            onChange={(e) => update("gender", (e.target.value || undefined) as UserProfile["gender"])}
            className={inputCls}
          >
            <option value="">—</option>
            <option value="female">Female</option>
            <option value="male">Male</option>
            <option value="other">Other</option>
          </select>
        </Field>

        <Field label={t(lang, "profile.income")}>
          <input
            type="number"
            inputMode="numeric"
            value={profile.annualIncome ?? ""}
            onChange={(e) =>
              update("annualIncome", e.target.value ? Number(e.target.value) : undefined)
            }
            className={inputCls}
            data-testid="profile-income"
          />
        </Field>

        <Field label={t(lang, "profile.occupation")}>
          <input
            type="text"
            value={profile.occupation ?? ""}
            onChange={(e) => update("occupation", e.target.value || undefined)}
            className={inputCls}
          />
        </Field>

        <Field label={t(lang, "profile.state")}>
          <select
            value={profile.state ?? ""}
            onChange={(e) => update("state", e.target.value || undefined)}
            className={inputCls}
          >
            <option value="">—</option>
            {STATES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </Field>

        <Field label={t(lang, "profile.category")}>
          <select
            value={profile.category ?? ""}
            onChange={(e) => update("category", (e.target.value || undefined) as UserProfile["category"])}
            className={inputCls}
          >
            <option value="">—</option>
            <option value="general">General</option>
            <option value="obc">OBC</option>
            <option value="sc">SC</option>
            <option value="st">ST</option>
            <option value="ews">EWS</option>
          </select>
        </Field>
      </Card>

      <Button
        size="lg"
        className="mt-5 w-full"
        onClick={() => setSaved(true)}
        data-testid="profile-save"
      >
        {t(lang, "profile.save")}
      </Button>
      {saved && (
        <p className="mt-2 text-center text-[var(--green)]" aria-live="polite">
          Saved on this device.
        </p>
      )}
    </div>
  );
}

const inputCls =
  "min-h-[48px] w-full rounded-[var(--radius)] border border-[var(--border)] bg-[var(--surface)] px-4 text-lg";

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block font-medium">{label}</span>
      {children}
    </label>
  );
}

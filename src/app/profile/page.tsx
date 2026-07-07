"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useSession } from "@/store/session";
import { t } from "@/lib/i18n";
import type { UserProfile } from "@/lib/types";

const STATES = [
  "Maharashtra", "Tamil Nadu", "Delhi", "Uttar Pradesh", "Bihar", "Karnataka",
  "West Bengal", "Gujarat", "Rajasthan", "Madhya Pradesh", "Kerala", "Punjab",
];

export default function ProfilePage() {
  const { lang, profile, setProfile } = useSession();
  const [saved, setSaved] = useState(false);

  function update<K extends keyof UserProfile>(key: K, value: UserProfile[K]) {
    setProfile({ [key]: value } as Partial<UserProfile>);
    setSaved(false);
  }

  return (
    <div className="mx-auto max-w-[560px] px-4 py-6">
      <h1 className="text-2xl font-bold">{t(lang, "profile.title")}</h1>
      <p className="mt-2 text-[var(--muted)]">{t(lang, "profile.hint")}</p>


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

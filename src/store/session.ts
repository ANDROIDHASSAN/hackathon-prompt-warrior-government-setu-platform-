"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { UserProfile } from "@/lib/types";
import type { LangCode } from "@/lib/i18n";

interface SessionState {
  lang: LangCode;
  profile: UserProfile;
  userId: string;
  setLang: (lang: LangCode) => void;
  setProfile: (patch: Partial<UserProfile>) => void;
  reset: () => void;
}

// Profile lives on-device (localStorage), not on our servers — data
// minimization by design (DPDP posture). It is attached to requests only when
// needed for eligibility. (claude.md §9)
export const useSession = create<SessionState>()(
  persist(
    (set) => ({
      lang: "en",
      profile: {},
      userId: "guest",
      setLang: (lang) => set({ lang }),
      setProfile: (patch) => set((s) => ({ profile: { ...s.profile, ...patch } })),
      reset: () => set({ profile: {}, lang: "en" }),
    }),
    { name: "setu-session" },
  ),
);

"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { UserProfile } from "@/lib/types";
import type { LangCode } from "@/lib/i18n";

interface SessionState {
  lang: LangCode;
  profile: UserProfile;
  userId: string;
  userName?: string;
  userRole?: string;
  setLang: (lang: LangCode) => void;
  setProfile: (patch: Partial<UserProfile>) => void;
  setUser: (userId: string, userName?: string, userRole?: string) => void;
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
      userName: undefined,
      userRole: undefined,
      setLang: (lang) => set({ lang }),
      setProfile: (patch) => set((s) => ({ profile: { ...s.profile, ...patch } })),
      setUser: (userId, userName, userRole) => set({ userId, userName, userRole }),
      reset: () => set({ profile: {}, lang: "en", userId: "guest", userName: undefined, userRole: undefined }),
    }),
    { name: "setu-session" },
  ),
);


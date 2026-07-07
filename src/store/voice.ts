"use client";

import { create } from "zustand";

export type VoiceState =
  | "idle"
  | "wake-detected"
  | "listening"
  | "transcribing"
  | "thinking"
  | "speaking"
  | "error-mic"
  | "error-network";

interface VoiceStore {
  state: VoiceState;
  transcript: string;
  lastAnswer: string;
  continuous: boolean;
  schemesQuery: string;
  setState: (s: VoiceState) => void;
  setTranscript: (t: string) => void;
  setLastAnswer: (a: string) => void;
  toggleContinuous: () => void;
  setSchemesQuery: (q: string) => void;
}

export const useVoiceStore = create<VoiceStore>((set) => ({
  state: "idle",
  transcript: "",
  lastAnswer: "",
  continuous: false,
  schemesQuery: "",
  setState: (state) => set({ state }),
  setTranscript: (transcript) => set({ transcript }),
  setLastAnswer: (lastAnswer) => set({ lastAnswer }),
  toggleContinuous: () => set((s) => ({ continuous: !s.continuous })),
  setSchemesQuery: (schemesQuery) => set({ schemesQuery }),
}));

export const VOICE_STATE_LABEL: Record<VoiceState, string> = {
  idle: "Tap to speak",
  "wake-detected": "Yes?",
  listening: "Listening…",
  transcribing: "Got it…",
  thinking: "Working…",
  speaking: "Speaking…",
  "error-mic": "Microphone blocked",
  "error-network": "Connection problem",
};

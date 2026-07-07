"use client";

import { create } from "zustand";
import type { AgentResult } from "@/agents/types";

export interface Message {
  id: string;
  role: "user" | "assistant";
  text: string;
  result?: AgentResult;
}

interface ConversationStore {
  messages: Message[];
  add: (m: Message) => void;
  clear: () => void;
  lastResult: () => AgentResult | undefined;
}

let counter = 0;
export function nextId(): string {
  counter += 1;
  return `m${counter}-${Date.now()}`;
}

export const useConversation = create<ConversationStore>((set, get) => ({
  messages: [],
  add: (m) => set((s) => ({ messages: [...s.messages, m] })),
  clear: () => set({ messages: [] }),
  lastResult: () => {
    const msgs = get().messages;
    for (let i = msgs.length - 1; i >= 0; i--) {
      if (msgs[i]!.result) return msgs[i]!.result;
    }
    return undefined;
  },
}));

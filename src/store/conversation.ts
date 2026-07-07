"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { AgentResult } from "@/agents/types";

export interface Message {
  id: string;
  role: "user" | "assistant";
  text: string;
  result?: AgentResult;
}

export interface ChatSession {
  id: string;
  title: string;
  messages: Message[];
  createdAt: string;
}

interface ConversationStore {
  sessions: ChatSession[];
  activeSessionId: string | null;
  messages: Message[]; // backward compatible active session messages
  
  // Actions
  createNewChat: (title?: string) => string;
  deleteChat: (id: string) => void;
  setActiveChat: (id: string) => void;
  add: (m: Message) => void;
  clear: () => void;
  lastResult: () => AgentResult | undefined;
  initialize: () => void;
}

let counter = 0;
export function nextId(): string {
  counter += 1;
  return `m${counter}-${Date.now()}`;
}

export const useConversation = create<ConversationStore>()(
  persist(
    (set, get) => {
      // Helper to initialize first session if none exists
      const initializeDefaultSession = () => {
        const id = `s-${Date.now()}`;
        const newSession: ChatSession = {
          id,
          title: "New Chat",
          messages: [],
          createdAt: new Date().toISOString(),
        };
        return {
          sessions: [newSession],
          activeSessionId: id,
          messages: [],
        };
      };

      return {
        sessions: [],
        activeSessionId: null,
        messages: [],

        initialize: () => {
          const s = get();
          if (s.sessions.length === 0 || !s.activeSessionId) {
            const defaultState = initializeDefaultSession();
            set(defaultState);
          }
        },

        createNewChat: (title) => {
          const id = `s-${Date.now()}`;
          const newSession: ChatSession = {
            id,
            title: title || "New Chat",
            messages: [],
            createdAt: new Date().toISOString(),
          };
          set((s) => ({
            sessions: [newSession, ...s.sessions],
            activeSessionId: id,
            messages: [],
          }));
          return id;
        },

        deleteChat: (id) => {
          set((s) => {
            const filteredSessions = s.sessions.filter((session) => session.id !== id);
            
            // If we deleted the active session, pick a new active session
            let nextActiveId = s.activeSessionId;
            let nextMessages = s.messages;

            if (s.activeSessionId === id) {
              if (filteredSessions.length > 0) {
                nextActiveId = filteredSessions[0]!.id;
                nextMessages = filteredSessions[0]!.messages;
              } else {
                // If no sessions left, create a fresh default one
                const defaultState = initializeDefaultSession();
                return {
                  sessions: defaultState.sessions,
                  activeSessionId: defaultState.activeSessionId,
                  messages: defaultState.messages,
                };
              }
            }

            return {
              sessions: filteredSessions,
              activeSessionId: nextActiveId,
              messages: nextMessages,
            };
          });
        },

        setActiveChat: (id) => {
          const session = get().sessions.find((s) => s.id === id);
          if (session) {
            set({
              activeSessionId: id,
              messages: session.messages,
            });
          }
        },

        add: (m) => {
          set((s) => {
            // Ensure there is an active session
            let activeId = s.activeSessionId;
            let currentSessions = [...s.sessions];

            if (!activeId || currentSessions.length === 0) {
              const defaultState = initializeDefaultSession();
              activeId = defaultState.activeSessionId;
              currentSessions = defaultState.sessions;
            }

            const sessionIndex = currentSessions.findIndex((session) => session.id === activeId);
            if (sessionIndex === -1) {
              // fallback if active session is lost somehow
              const defaultState = initializeDefaultSession();
              return {
                sessions: defaultState.sessions,
                activeSessionId: defaultState.activeSessionId,
                messages: [m],
              };
            }

            const session = currentSessions[sessionIndex]!;
            const updatedMessages = [...session.messages, m];
            
            // Generate title from first user message if it's currently "New Chat"
            let updatedTitle = session.title;
            if (session.title === "New Chat" && m.role === "user") {
              updatedTitle = m.text.length > 30 ? m.text.slice(0, 27) + "..." : m.text;
            }

            const updatedSession = {
              ...session,
              title: updatedTitle,
              messages: updatedMessages,
            };

            currentSessions[sessionIndex] = updatedSession;

            return {
              sessions: currentSessions,
              messages: updatedMessages,
            };
          });
        },

        clear: () => {
          set((s) => {
            const activeId = s.activeSessionId;
            if (!activeId) return {};

            const updatedSessions = s.sessions.map((session) => {
              if (session.id === activeId) {
                return { ...session, messages: [] };
              }
              return session;
            });

            return {
              sessions: updatedSessions,
              messages: [],
            };
          });
        },

        lastResult: () => {
          const msgs = get().messages;
          for (let i = msgs.length - 1; i >= 0; i--) {
            if (msgs[i]!.result) return msgs[i]!.result;
          }
          return undefined;
        },
      };
    },
    {
      name: "setu-conversations",
      // Only keep serializable fields in storage.
      partialize: (state) => ({
        sessions: state.sessions,
        activeSessionId: state.activeSessionId,
      }),
    },
  ),
);


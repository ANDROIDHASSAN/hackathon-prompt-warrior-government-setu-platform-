"use client";

import { useState, useEffect } from "react";
import { Plus, Trash2, MessageSquare, Menu, X } from "lucide-react";
import { MessageList } from "@/components/MessageList";
import { AgentActivity } from "@/components/AgentActivity";
import { VoiceBar } from "@/components/VoiceBar";
import { VoiceOrb } from "@/components/VoiceOrb";
import { useSetu } from "@/hooks/useSetu";
import { useSession } from "@/store/session";
import { useConversation } from "@/store/conversation";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";

export default function ChatPage() {
  const { lang } = useSession();
  const { ask, toggleMic, voiceState, listening, interim, micSupported, messages } =
    useSetu();
  const lastResult = useConversation((s) => s.lastResult)();
  
  const {
    sessions,
    activeSessionId,
    createNewChat,
    deleteChat,
    setActiveChat,
    initialize,
  } = useConversation();

  const [mounted, setMounted] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Client-side initialization to avoid hydration mismatches
  useEffect(() => {
    initialize();
    setMounted(true);
  }, [initialize]);

  if (!mounted) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-[var(--ashoka)] border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="mx-auto flex max-w-[1200px] flex-col md:flex-row gap-6 px-4 py-6 relative">
      {/* Mobile Drawer Backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/40 md:hidden transition-opacity"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar for Chat Sessions (ChatGPT style history) */}
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-50 flex w-[280px] flex-col border-r border-[var(--border)] bg-[var(--surface)] p-4 shadow-xl transition-transform duration-300 md:static md:w-[250px] md:translate-x-0 md:border-none md:p-0 md:shadow-none shrink-0",
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        )}
      >
        {/* Mobile Header in Drawer */}
        <div className="flex items-center justify-between md:hidden mb-4 border-b border-[var(--border)] pb-3">
          <span className="font-bold text-[var(--ashoka)]">Chat History</span>
          <button
            onClick={() => setSidebarOpen(false)}
            className="rounded p-1 text-[var(--muted)] hover:bg-black/5"
            aria-label="Close menu"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Create New Chat Button */}
        <button
          onClick={() => {
            createNewChat();
            setSidebarOpen(false);
          }}
          className="flex items-center justify-center gap-2 w-full py-2.5 px-4 bg-[var(--ashoka)] hover:bg-[var(--ashoka-soft)] text-white hover:text-[var(--ashoka)] transition-all rounded-[var(--radius)] text-sm font-semibold shadow-sm hover:shadow-md cursor-pointer mb-4"
        >
          <Plus className="h-4 w-4" />
          <span>New Chat</span>
        </button>

        {/* Sessions list */}
        <div className="flex-1 overflow-y-auto space-y-1.5 max-h-[calc(100vh-220px)] md:max-h-[calc(100vh-180px)] pr-1">
          {sessions.map((session) => (
            <div
              key={session.id}
              className={cn(
                "flex w-full items-center justify-between rounded-[var(--radius)] text-sm font-medium transition-all group",
                session.id === activeSessionId
                  ? "bg-[var(--ashoka-soft)] text-[var(--ashoka)] font-semibold shadow-sm"
                  : "text-[var(--muted)] hover:bg-black/5 hover:text-[var(--ink)]"
              )}
            >
              <button
                onClick={() => {
                  setActiveChat(session.id);
                  setSidebarOpen(false);
                }}
                className="flex flex-1 items-center gap-2.5 p-2.5 text-left min-w-0"
              >
                <MessageSquare className="h-4 w-4 shrink-0" />
                <span className="truncate">{session.title}</span>
              </button>
              <button
                onClick={() => deleteChat(session.id)}
                className="mr-1.5 rounded p-1.5 text-[var(--muted)] hover:bg-black/10 hover:text-[var(--danger)] transition-all opacity-100 md:opacity-0 md:group-hover:opacity-100 focus-visible:opacity-100 cursor-pointer"
                aria-label={`Delete chat ${session.title}`}
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      </aside>

      {/* Main Conversation Container */}
      <div className="flex-1 grid gap-6 lg:grid-cols-[1fr_320px]">
        <section className="flex min-h-[60vh] flex-col">
          {/* Mobile history control buttons */}
          <div className="flex items-center justify-between border-b border-[var(--border)] pb-3 mb-4 md:hidden">
            <button
              onClick={() => setSidebarOpen(true)}
              className="flex items-center gap-2 px-3 py-1.5 rounded-[var(--radius)] border border-[var(--border)] bg-[var(--surface)] text-sm font-semibold text-[var(--ashoka)] hover:bg-[var(--ashoka-soft)] cursor-pointer"
            >
              <Menu className="h-4 w-4" />
              <span>History</span>
            </button>
            <button
              onClick={() => createNewChat()}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-[var(--radius)] bg-[var(--ashoka)] text-white text-sm font-semibold hover:bg-[var(--ashoka-soft)] hover:text-[var(--ashoka)] transition-all cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              <span>New Chat</span>
            </button>
          </div>

          {/* Messages list / Voice Orb */}
          {messages.length === 0 ? (
            <div className="flex flex-1 flex-col items-center justify-center gap-4 text-center">
              <VoiceOrb state={voiceState} onClick={toggleMic} />
              <p className="text-lg text-[var(--muted)]">{t(lang, "home.ask")}</p>
            </div>
          ) : (
            <div className="flex-1">
              <MessageList messages={messages} />
            </div>
          )}
          
          {/* Voice bar */}
          <div className="sticky bottom-0 mt-4 bg-[var(--bg)] pt-2">
            <VoiceBar
              onAsk={ask}
              onToggleMic={toggleMic}
              listening={listening}
              interim={interim}
              micSupported={micSupported}
            />
          </div>
        </section>

        {/* Side activity panel */}
        <div className="lg:sticky lg:top-24 lg:self-start">
          <AgentActivity result={lastResult} />
        </div>
      </div>
    </div>
  );
}

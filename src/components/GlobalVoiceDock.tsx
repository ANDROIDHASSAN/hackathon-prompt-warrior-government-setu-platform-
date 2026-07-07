"use client";

import { useState } from "react";
import { usePathname } from "next/navigation";
import { Mic, X, RotateCcw, Square, Volume2 } from "lucide-react";
import { useSetu } from "@/hooks/useSetu";
import { useSession } from "@/store/session";
import { useConversation } from "@/store/conversation";
import { speak, stopSpeaking } from "@/lib/client";
import { VOICE_STATE_LABEL, useVoiceStore } from "@/store/voice";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";

/**
 * Always-present voice control so the WHOLE platform is operable hands-free from
 * any page (claude.md §8). Tap once and speak — SETU navigates, answers, files
 * complaints, and reads results aloud. Captions shown for accessibility.
 */
export function GlobalVoiceDock() {
  const pathname = usePathname();
  const { lang } = useSession();
  const { toggleMic, voiceState, listening, interim, micSupported } = useSetu();
  const transcript = useVoiceStore((s) => s.transcript);
  const messages = useConversation((s) => s.messages);
  const [open, setOpen] = useState(false);

  // Home and Chat already have a prominent mic; avoid a second recorder there.
  if (pathname === "/" || pathname === "/chat") return null;

  const lastAssistant = [...messages].reverse().find((m) => m.role === "assistant");
  const busy = voiceState === "thinking" || voiceState === "transcribing";
  const showBubble = open || listening || busy || voiceState === "speaking";

  return (
    <div className="fixed bottom-4 right-4 z-50 flex flex-col items-end gap-2 print:hidden">
      {showBubble && (
        <div
          className="card max-w-[min(88vw,360px)] p-3"
          role="status"
          aria-live="polite"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-semibold text-[var(--ashoka)]">
              {VOICE_STATE_LABEL[voiceState]}
            </span>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close"
              className="rounded p-1 text-[var(--muted)] hover:bg-black/5"
            >
              <X className="h-4 w-4" aria-hidden />
            </button>
          </div>
          {listening && interim && (
            <p className="mt-1 text-sm text-[var(--muted)]">Listening…</p>
          )}
          {transcript && !listening && (
            <p className="mt-1 text-sm font-semibold text-[var(--muted)]">
              You: <span className="font-normal text-[var(--ink)]">&quot;{transcript}&quot;</span>
            </p>
          )}
          {lastAssistant && !listening && (
            <p className={cn("mt-1 line-clamp-4 text-sm", transcript && "mt-2 border-t border-black/5 pt-2")}>
              SETU: {lastAssistant.text}
            </p>
          )}
          <div className="mt-2 flex gap-1">
            <button
              type="button"
              onClick={() => {
                if (lastAssistant) {
                  stopSpeaking();
                  void speak(lastAssistant.text, lang);
                }
              }}
              className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-[var(--ashoka)] hover:bg-[var(--ashoka-soft)]"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden /> {t(lang, "common.repeat")}
            </button>
            <button
              type="button"
              onClick={() => stopSpeaking()}
              className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-[var(--muted)] hover:bg-black/5"
            >
              <Square className="h-3.5 w-3.5" aria-hidden /> {t(lang, "common.stop")}
            </button>
          </div>
        </div>
      )}

      <button
        type="button"
        onClick={() => {
          setOpen(true);
          toggleMic();
        }}
        aria-label={listening ? t(lang, "common.stop") : t(lang, "home.idle")}
        aria-pressed={listening}
        data-testid="global-mic"
        className={cn(
          "flex h-16 w-16 items-center justify-center rounded-full text-white shadow-lg transition-transform hover:scale-105 focus-visible:outline-none",
          listening && "animate-orb-pulse",
        )}
        style={{ background: "linear-gradient(135deg,#f59e0b,#ea580c)" }}
      >
        {voiceState === "speaking" ? (
          <Volume2 className="h-7 w-7" aria-hidden />
        ) : (
          <Mic className="h-7 w-7" aria-hidden />
        )}
      </button>
      {!micSupported && (
        <span className="sr-only">Voice input is unavailable; use the chat page to type.</span>
      )}
    </div>
  );
}

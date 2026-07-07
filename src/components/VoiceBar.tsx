"use client";

import { useState } from "react";
import { Mic, Send, RotateCcw, Square } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useSession } from "@/store/session";
import { t } from "@/lib/i18n";
import { speak, stopSpeaking } from "@/lib/client";
import { useConversation } from "@/store/conversation";
import { cn } from "@/lib/utils";

interface VoiceBarProps {
  onAsk: (text: string) => void;
  onToggleMic: () => void;
  listening: boolean;
  interim: string;
  micSupported: boolean;
}

export function VoiceBar({
  onAsk,
  onToggleMic,
  listening,
  interim,
  micSupported,
}: VoiceBarProps) {
  const { lang } = useSession();
  const [value, setValue] = useState("");
  const lastResult = useConversation((s) => s.lastResult);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!value.trim()) return;
    onAsk(value.trim());
    setValue("");
  }

  return (
    <div className="space-y-2">
      {(listening || interim) && (
        <p className="text-center text-sm text-[var(--muted)]" aria-live="polite">
          {interim || t(lang, "home.listening")}
        </p>
      )}
      <form onSubmit={submit} className="flex items-end gap-2">
        <Button
          type="button"
          size="icon"
          variant={listening ? "primary" : "secondary"}
          onClick={onToggleMic}
          aria-pressed={listening}
          aria-label={listening ? t(lang, "common.stop") : t(lang, "home.idle")}
          className={cn("shrink-0", listening && "animate-orb-pulse")}
          data-testid="mic-button"
        >
          <Mic className="h-5 w-5" aria-hidden />
        </Button>

        <label className="flex-1">
          <span className="sr-only">{t(lang, "chat.placeholder")}</span>
          <input
            type="text"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            placeholder={t(lang, "chat.placeholder")}
            className="min-h-[48px] w-full rounded-[var(--radius)] border border-[var(--border)] bg-[var(--surface)] px-4 text-lg"
            data-testid="chat-input"
          />
        </label>

        <Button type="submit" size="icon" aria-label={t(lang, "chat.send")} data-testid="send-button">
          <Send className="h-5 w-5" aria-hidden />
        </Button>
      </form>

      {!micSupported && (
        <p className="text-center text-xs text-[var(--muted)]">
          Voice input isn’t available in this browser — you can type, and answers are still read aloud.
        </p>
      )}

      <div className="flex justify-center gap-2">
        <Button
          type="button"
          variant="ghost"
          size="md"
          onClick={() => {
            const a = lastResult()?.answer;
            if (a) {
              stopSpeaking();
              void speak(a, lang);
            }
          }}
          aria-label={t(lang, "common.repeat")}
        >
          <RotateCcw className="h-4 w-4" aria-hidden /> {t(lang, "common.repeat")}
        </Button>
        <Button type="button" variant="ghost" size="md" onClick={() => stopSpeaking()}>
          <Square className="h-4 w-4" aria-hidden /> {t(lang, "common.stop")}
        </Button>
      </div>
    </div>
  );
}

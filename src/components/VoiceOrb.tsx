"use client";

import { Mic, Loader2, Volume2, MicOff } from "lucide-react";
import { cn } from "@/lib/utils";
import { type VoiceState, VOICE_STATE_LABEL } from "@/store/voice";

const ICON: Record<VoiceState, React.ReactNode> = {
  idle: <Mic className="h-10 w-10" aria-hidden />,
  "wake-detected": <Mic className="h-10 w-10" aria-hidden />,
  listening: <Mic className="h-10 w-10" aria-hidden />,
  transcribing: <Loader2 className="h-10 w-10 animate-spin" aria-hidden />,
  thinking: <Loader2 className="h-10 w-10 animate-spin" aria-hidden />,
  speaking: <Volume2 className="h-10 w-10" aria-hidden />,
  "error-mic": <MicOff className="h-10 w-10" aria-hidden />,
  "error-network": <MicOff className="h-10 w-10" aria-hidden />,
};

export function VoiceOrb({
  state,
  label,
  onClick,
}: {
  state: VoiceState;
  label?: string;
  onClick?: () => void;
}) {
  const active = state === "listening" || state === "wake-detected";
  const busy = state === "thinking" || state === "transcribing";
  const error = state === "error-mic" || state === "error-network";

  return (
    <div className="flex flex-col items-center gap-4">
      <button
        type="button"
        onClick={onClick}
        aria-label={label ?? VOICE_STATE_LABEL[state]}
        data-voice-state={state}
        style={
          error
            ? undefined
            : { background: "radial-gradient(circle at 35% 30%, #fb923c, #ea580c 65%, #c2410c)" }
        }
        className={cn(
          "relative flex h-40 w-40 items-center justify-center rounded-full text-white shadow-lg transition-transform focus-visible:outline-none",
          error && "bg-[var(--danger)]",
          !error && !busy && "hover:scale-105",
        )}
      >
        {/* Breathing / ripple layers (disabled under prefers-reduced-motion). */}
        {!error && (
          <span
            className={cn(
              "pointer-events-none absolute inset-0 rounded-full bg-[var(--saffron)]",
              active ? "animate-orb-pulse" : "animate-breathe",
            )}
            aria-hidden
          />
        )}
        {active && (
          <span
            className="pointer-events-none absolute inset-0 rounded-full border-4 border-white/40"
            style={{ animation: "orb-ripple 1.4s ease-out infinite" }}
            aria-hidden
          />
        )}
        <span className="relative z-10">{ICON[state]}</span>
      </button>
      <p
        className="min-h-[1.75rem] text-lg font-medium text-[var(--ink)]"
        aria-live="polite"
        data-testid="voice-state-label"
      >
        {label ?? VOICE_STATE_LABEL[state]}
      </p>
    </div>
  );
}

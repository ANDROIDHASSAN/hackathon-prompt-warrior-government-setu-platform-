import * as React from "react";
import { cn } from "@/lib/utils";

type Tone = "neutral" | "green" | "saffron" | "ashoka" | "danger" | "warn";

const TONE: Record<Tone, string> = {
  neutral: "bg-black/5 text-[var(--ink)]",
  green: "bg-[var(--green)]/12 text-[var(--green)]",
  saffron: "bg-[var(--saffron)]/15 text-[var(--saffron-strong)]",
  ashoka: "bg-[var(--ashoka)]/12 text-[var(--ashoka)]",
  danger: "bg-[var(--danger)]/12 text-[var(--danger)]",
  warn: "bg-[var(--warn)]/15 text-[var(--warn)]",
};

export function Badge({
  tone = "neutral",
  className,
  ...props
}: React.HTMLAttributes<HTMLSpanElement> & { tone?: Tone }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-sm font-medium",
        TONE[tone],
        className,
      )}
      {...props}
    />
  );
}

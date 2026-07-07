"use client";

import { cn } from "@/lib/utils";
import type { Message } from "@/store/conversation";
import { SchemeRecommendations } from "./SchemeRecommendations";

export function MessageList({ messages }: { messages: Message[] }) {
  return (
    <div className="space-y-4" aria-live="polite">
      {messages.map((m) => (
        <div
          key={m.id}
          className={cn("flex", m.role === "user" ? "justify-end" : "justify-start")}
        >
          <div
            className={cn(
              "max-w-[85%] rounded-[var(--radius-lg)] px-4 py-3",
              m.role === "user"
                ? "bg-[var(--ashoka)] text-white"
                : "border border-[var(--border)] bg-[var(--surface)]",
            )}
          >
            <p className="whitespace-pre-wrap text-lg leading-relaxed">{m.text}</p>
            {m.result && <SchemeRecommendations result={m.result} />}
          </div>
        </div>
      ))}
    </div>
  );
}

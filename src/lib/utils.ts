import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

/** Tailwind-aware className combiner used by every UI component. */
export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

/**
 * Deterministic-ish tracking ID: SETU-<year>-<6 digits>.
 * Uniqueness is enforced at the store layer; this generates a candidate.
 * A seed can be supplied for reproducible tests.
 */
export function makeTrackingId(seq: number, year = 2026): string {
  const padded = String(seq % 1_000_000).padStart(6, "0");
  return `SETU-${year}-${padded}`;
}

/** Split streamed text into speakable sentence chunks (for sentence-by-sentence TTS). */
export function splitSentences(text: string): string[] {
  return text
    .split(/(?<=[.!?।])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

export function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n));
}

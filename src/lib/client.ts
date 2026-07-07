"use client";

import type { AgentResult } from "@/agents/types";
import type { UserProfile, Complaint, Service } from "@/lib/types";

async function postJson<T>(url: string, body: unknown): Promise<T> {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`${url}:${res.status}`);
  return (await res.json()) as T;
}

export async function sendMessage(input: {
  message: string;
  profile?: UserProfile;
  userId?: string;
  media?: string;
  conversationId?: string;
  turnIndex?: number;
}): Promise<AgentResult> {
  const data = await postJson<{ result: AgentResult }>("/api/agent/chat", input);
  return data.result;
}

export interface SchemeSearchRow {
  scheme: import("@/lib/types").Scheme;
  score: number;
  eligible: boolean;
  reasons: string[];
  unknowns: string[];
  fitScore: number;
}

export async function searchSchemes(
  query: string,
  profile?: UserProfile,
): Promise<SchemeSearchRow[]> {
  const data = await postJson<{ results: SchemeSearchRow[] }>("/api/schemes/search", {
    query,
    profile,
  });
  return data.results;
}

export async function listComplaints(userId?: string): Promise<Complaint[]> {
  const url = userId
    ? `/api/complaints?userId=${encodeURIComponent(userId)}`
    : "/api/complaints";
  const res = await fetch(url);
  if (!res.ok) throw new Error(`complaints:${res.status}`);
  const data = (await res.json()) as { complaints: Complaint[] };
  return data.complaints;
}

export async function getComplaint(trackingId: string): Promise<Complaint | null> {
  const res = await fetch(`/api/complaints/${encodeURIComponent(trackingId)}`);
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`complaint:${res.status}`);
  const data = (await res.json()) as { complaint: Complaint };
  return data.complaint;
}

export async function fetchServices(): Promise<{ serviceId: string; name: string }[]> {
  const res = await fetch("/api/documents/requirements");
  if (!res.ok) throw new Error(`services:${res.status}`);
  const data = (await res.json()) as { services: { serviceId: string; name: string }[] };
  return data.services;
}

export async function fetchService(serviceId: string): Promise<Service | null> {
  const res = await fetch(
    `/api/documents/requirements?serviceId=${encodeURIComponent(serviceId)}`,
  );
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`service:${res.status}`);
  const data = (await res.json()) as { service: Service };
  return data.service;
}

/** Speak text: try ElevenLabs via the server, else browser SpeechSynthesis. */
export async function speak(text: string, language = "en"): Promise<void> {
  if (!text) return;
  try {
    const res = await fetch("/api/voice/speak", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text, language }),
    });
    const ct = res.headers.get("Content-Type") ?? "";
    if (res.ok && ct.includes("audio")) {
      const blob = await res.blob();
      await playBlob(blob);
      return;
    }
  } catch {
    // fall through to browser TTS
  }
  browserSpeak(text, language);
}

function playBlob(blob: Blob): Promise<void> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(blob);
    const audio = new Audio(url);
    audio.onended = () => {
      URL.revokeObjectURL(url);
      resolve();
    };
    audio.onerror = () => {
      URL.revokeObjectURL(url);
      resolve();
    };
    void audio.play().catch(() => resolve());
  });
}

export function browserSpeak(text: string, language = "en"): void {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  const u = new SpeechSynthesisUtterance(text);
  u.lang = languageToBcp47(language);
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(u);
}

export function stopSpeaking(): void {
  if (typeof window !== "undefined" && "speechSynthesis" in window) {
    window.speechSynthesis.cancel();
  }
}

function languageToBcp47(code: string): string {
  const map: Record<string, string> = {
    en: "en-IN",
    hi: "hi-IN",
    mr: "mr-IN",
    ta: "ta-IN",
    bn: "bn-IN",
    te: "te-IN",
  };
  return map[code] ?? "en-IN";
}

import { json } from "@/lib/http";
import { capabilities, isTestMode } from "@/lib/env";
import { getSchemes, getServices } from "@/lib/corpus";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Liveness + honest dependency status (claude.md §6). */
export function GET() {
  const schemes = getSchemes().length;
  const services = getServices().length;
  return json({
    status: "ok",
    testMode: isTestMode,
    corpus: { schemes, services },
    providers: {
      groq: capabilities.groq ? "live" : "stub",
      elevenLabs: capabilities.elevenLabs ? "live" : "browser-fallback",
      bhashini: capabilities.bhashini ? "live" : "groq-fallback",
      mongo: capabilities.mongo ? "live" : "in-memory",
      upstash: capabilities.upstash ? "live" : "in-memory",
      digilocker: capabilities.digilocker ? "live" : "sandbox-mock",
    },
    time: new Date().toISOString(),
  });
}

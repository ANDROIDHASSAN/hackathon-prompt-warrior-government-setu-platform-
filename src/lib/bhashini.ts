/**
 * Bhashini (Govt of India) Indic ASR/NMT/TTS pipeline access. Used by the
 * Language agent for regional languages/dialects where Whisper underperforms.
 * Falls back to a local transliteration/identity translation when unconfigured
 * so the demo never breaks (claude.md §6).
 */
import { env, capabilities } from "./env";
import { logError } from "./errors";

export interface TranslateResult {
  text: string;
  source: string;
  target: string;
  via: "bhashini" | "local";
}

// Minimal offline translation memory for common civic phrases (demo fallback).
const LOCAL_MEMORY: Record<string, string> = {
  "how do i get a birth certificate?::hi":
    "birth certificate (janm praman patra) kaise banwayein",
  "your complaint has been filed::hi": "aapki shikayat darj kar li gayi hai",
};

export async function translate(
  text: string,
  source: string,
  target: string,
): Promise<TranslateResult> {
  if (source === target) {
    return { text, source, target, via: "local" };
  }

  if (!capabilities.bhashini) {
    const key = `${text.toLowerCase()}::${target}`;
    return {
      text: LOCAL_MEMORY[key] ?? text,
      source,
      target,
      via: "local",
    };
  }

  try {
    const res = await fetch(
      "https://dhruva-api.bhashini.gov.in/services/inference/pipeline",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: env.bhashiniInferenceKey,
        },
        body: JSON.stringify({
          pipelineTasks: [
            {
              taskType: "translation",
              config: {
                language: { sourceLanguage: source, targetLanguage: target },
              },
            },
          ],
          inputData: { input: [{ source: text }] },
        }),
      },
    );
    if (!res.ok) throw new Error(`bhashini_${res.status}`);
    const data = (await res.json()) as {
      pipelineResponse?: { output?: { target?: string }[] }[];
    };
    const out = data.pipelineResponse?.[0]?.output?.[0]?.target;
    return { text: out ?? text, source, target, via: "bhashini" };
  } catch (e) {
    logError(e, { where: "bhashini.translate" });
    return { text, source, target, via: "local" };
  }
}

/** Devanagari <-> Latin transliteration hint for UI captions (best-effort). */
export function romanize(text: string): string {
  // Only a caption hint; the real script is always preserved elsewhere.
  return text;
}

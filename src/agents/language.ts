/** Language agent — translate/transliterate via Bhashini (spec §6.5). */
import { translate } from "@/lib/bhashini";
import { detectLanguageLocal } from "@/lib/groq";
import { type AgentResult, type AgentInput } from "./types";

// "translate X to Tamil" style extraction; defaults target to English.
const TARGET_RE = /\b(?:to|into|in|me|mein|में)\s+(english|hindi|marathi|tamil|bengali|telugu|angrezi|अंग्रेज़ी|हिंदी)\b/i;
const NAME_TO_ISO: Record<string, string> = {
  english: "en",
  angrezi: "en",
  "अंग्रेज़ी": "en",
  hindi: "hi",
  "हिंदी": "hi",
  marathi: "mr",
  tamil: "ta",
  bengali: "bn",
  telugu: "te",
};

export async function runLanguage(input: AgentInput): Promise<AgentResult> {
  const source = detectLanguageLocal(input.message);
  const m = input.message.match(TARGET_RE);
  const target = m ? (NAME_TO_ISO[m[1]!.toLowerCase()] ?? "en") : "en";

  // Strip the instruction part so we translate the actual content.
  const content = input.message.replace(TARGET_RE, "").replace(/\btranslate\b/i, "").trim();
  const result = await translate(content || input.message, source, target);

  const grounded = `In ${target}: ${result.text}`;

  return {
    agent: "language",
    answer: grounded,
    citations: [
      {
        sourceId: "bhashini",
        title: "Bhashini — National Language Translation Mission",
        url: "https://bhashini.gov.in",
        snippet: `Translation ${source} → ${target} via ${result.via}.`,
      },
    ],
    actions: [{ type: "translate", payload: { source, target, text: result.text, via: result.via } }],
    language: target,
    confidence: result.via === "bhashini" ? 0.9 : 0.6,
    needsHuman: false,
    trace: [{ step: "bhashini_pipeline", detail: `${source}->${target} (${result.via})` }],
  };
}

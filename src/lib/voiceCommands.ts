/** Global voice-command router (spec §7.4). Maps utterances (any language) to
 *  app intents so every screen action has a voice equivalent. Deterministic and
 *  shared between the client hook and the /api/voice/command route. */
import { LANGUAGES, type LangCode } from "./i18n";

export type VoiceCommand =
  | { action: "navigate"; target: "home" | "chat" | "schemes" | "complaints" | "profile" | "about" }
  | { action: "repeat" }
  | { action: "stop" }
  | { action: "help" }
  | { action: "switchLanguage"; lang: LangCode }
  | { action: "fillForm" }
  | { action: "ask"; text: string };

const LANG_NAME_TO_CODE: Record<string, LangCode> = {
  english: "en",
  angrezi: "en",
  hindi: "hi",
  "हिंदी": "hi",
  marathi: "mr",
  "मराठी": "mr",
  tamil: "ta",
  bengali: "bn",
  telugu: "te",
};

export function routeVoiceCommand(utteranceRaw: string): VoiceCommand {
  const u = utteranceRaw.trim().toLowerCase();

  const wordCount = u.split(/\s+/).filter(Boolean).length;

  if (/\b(stop|bas|बस|रुको|ruk|cancel|chup)\b/.test(u)) return { action: "stop" };
  if (/\b(repeat|dobara|दोबारा|phir se|फिर से|again|say again)\b/.test(u))
    return { action: "repeat" };
  // "help"/"madad" opens the help menu only when spoken alone — inside a longer
  // request ("mujhe madad chahiye ghar ke liye") it's a real query, not a command.
  if (wordCount <= 2 && /\b(help|madad|मदद|sahayata)\b/.test(u)) return { action: "help" };

  // Language switch.
  const langMatch = u.match(
    /\b(?:in|me|mein|में|switch to|bolo|speak)\s+(english|angrezi|hindi|हिंदी|marathi|मराठी|tamil|bengali|telugu)\b/,
  );
  if (langMatch) {
    const code = LANG_NAME_TO_CODE[langMatch[1]!];
    if (code) return { action: "switchLanguage", lang: code };
  }
  const bareLang = LANGUAGES.find((l) => u === l.label.toLowerCase() || u === l.native.toLowerCase());
  if (bareLang) return { action: "switchLanguage", lang: bareLang.code };

  if (/\b(form bharo|form fill|fill (the )?form|फॉर्म भरो)\b/.test(u))
    return { action: "fillForm" };

  // Navigation.
  if (/\b(scheme|yojana|योजना|schemes dikhao)\b/.test(u))
    return { action: "navigate", target: "schemes" };
  if (/\b(complaint|shikayat|शिकायत|complaints|status|track)\b/.test(u))
    return { action: "navigate", target: "complaints" };
  if (/\b(profile|प्रोफ़ाइल|profile kholo)\b/.test(u))
    return { action: "navigate", target: "profile" };
  if (/\b(about|jankari|जानकारी)\b/.test(u))
    return { action: "navigate", target: "about" };
  // Note: "ghar/घर" is intentionally excluded — it means "house" in most civic
  // queries (housing schemes), not "home page".
  if (/\b(home page|start|shuru|शुरू|mukhya|home screen)\b/.test(u) || u === "home")
    return { action: "navigate", target: "home" };
  if (/\b(chat|baat|बात)\b/.test(u)) return { action: "navigate", target: "chat" };

  // Otherwise treat as a question for the agent.
  return { action: "ask", text: utteranceRaw.trim() };
}

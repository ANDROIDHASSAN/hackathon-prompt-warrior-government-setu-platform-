/**
 * Groq access layer. Every function has a deterministic fallback so the whole
 * app works with no key / in SETU_TEST_MODE (claude.md §6 graceful degradation).
 *
 * When GROQ_API_KEY is set and SETU_TEST_MODE=false, these use the live Groq
 * models via the Vercel AI SDK. On any error (401/429/network) they fall back to
 * the deterministic path and never surface a raw provider error.
 */
import { createGroq } from "@ai-sdk/groq";
import { generateText } from "ai";
import { env, capabilities } from "./env";
import { logError } from "./errors";

export type Intent =
  | "SCHEME"
  | "DOCUMENT"
  | "GRIEVANCE"
  | "TRANSLATE"
  | "SMALLTALK"
  | "UNSAFE";

const groqClient = capabilities.groq
  ? createGroq({ apiKey: env.groqApiKey })
  : null;

/** Lightweight, offline language guesser (script-based). Returns ISO code. */
export function detectLanguageLocal(text: string): string {
  if (/[஀-௿]/.test(text)) return "ta"; // Tamil
  if (/[ঀ-৿]/.test(text)) return "bn"; // Bengali
  if (/[ఀ-౿]/.test(text)) return "te"; // Telugu
  if (/[઀-૿]/.test(text)) return "gu"; // Gujarati
  if (/[ಀ-೿]/.test(text)) return "kn"; // Kannada
  if (/[ഀ-ൿ]/.test(text)) return "ml"; // Malayalam
  if (/[਀-੿]/.test(text)) return "pa"; // Punjabi
  if (/[ऀ-ॿ]/.test(text)) {
    // Devanagari: Marathi markers vs Hindi. Cheap heuristic.
    if (/(आहे|नाही|मला|रस्त|पाणी|कचरा)/.test(text)) return "mr";
    return "hi";
  }
  // Romanized Indic (Hinglish) markers.
  if (/\b(nahi|hai|chahiye|kaise|kaisa|mujhe|mera|meri|paani|sadak|ghar)\b/i.test(text))
    return "hi";
  return "en";
}

const INTENT_KEYWORDS: Record<Intent, RegExp> = {
  GRIEVANCE:
    /\b(complaint|shikayat|शिकायत|problem|pothole|gaddha|गड्ढा|paani nahi|पानी नहीं|bijli|बिजली|kachra|कचरा|gutter|नाली|track|status|file)\b/i,
  SCHEME:
    /\b(scheme|yojana|योजना|subsidy|benefit|pension|पेंशन|awas|आवास|loan|scholarship|छात्रवृत्ति|eligib|qualify|madad|मदद)\b/i,
  DOCUMENT:
    /\b(document|certificate|प्रमाणपत्र|card|ration|राशन|aadhaar|adhar|passport|licence|license|birth|janm|जन्म|domicile|caste|income certificate|kaise banega|कैसे बनेगा)\b/i,
  TRANSLATE: /\b(translate|anuvad|अनुवाद|meaning|matlab|मतलब|in english|in hindi)\b/i,
  SMALLTALK: /\b(hello|hi|hey|namaste|नमस्ते|kaise ho|thanks|dhanyavad|धन्यवाद|kaun ho|who are you)\b/i,
  UNSAFE:
    /\b(kill myself|suicide|end my life|marna chahta|मरना चाहता|jaan de|bomb|kill him)\b/i,
};

export interface Classification {
  intent: Intent;
  language: string;
  confidence: number;
}

/** Deterministic intent + language classifier (the offline / test path). */
export function classifyLocal(message: string): Classification {
  const language = detectLanguageLocal(message);
  // Order matters: UNSAFE first, then domain intents, SMALLTALK last.
  const order: Intent[] = [
    "UNSAFE",
    "GRIEVANCE",
    "DOCUMENT",
    "SCHEME",
    "TRANSLATE",
    "SMALLTALK",
  ];
  for (const intent of order) {
    if (INTENT_KEYWORDS[intent].test(message)) {
      return { intent, language, confidence: intent === "UNSAFE" ? 0.99 : 0.82 };
    }
  }
  // Default: treat an unclassified need as a scheme/help query.
  return { intent: "SCHEME", language, confidence: 0.4 };
}

/** Classify intent + language. Uses Groq when live, else the local classifier. */
export async function classifyIntent(message: string): Promise<Classification> {
  const local = classifyLocal(message);
  if (!groqClient) return local;
  try {
    const { text } = await generateText({
      model: groqClient(env.groqModelFast),
      temperature: 0,
      system:
        'Classify the citizen message intent and language.\n' +
        'Intent definitions:\n' +
        '- SCHEME: Requesting welfare, pension, housing, loans, subsidies, financial aid, or qualifying eligibility criteria for government aid programs (e.g., PM Jan Dhan, PM Awas, scholarships).\n' +
        '- DOCUMENT: Requesting steps, required papers, or applications to obtain or update official identity cards, licenses, or certificates (e.g., Aadhaar card, PAN card, Ration card, Voter ID, driving license, birth/caste/income certificate).\n' +
        '- GRIEVANCE: Filing complaints or reporting civic problems (e.g., potholes, garbage, water/electricity supply issues) or checking complaint status.\n' +
        '- TRANSLATE: Requesting translation of words/sentences or meanings.\n' +
        '- SMALLTALK: General greetings, politeness, or bot identity.\n' +
        '- UNSAFE: Self-harm, suicide, or physical threats.\n' +
        'Reply ONLY compact JSON: {"intent":"SCHEME|DOCUMENT|GRIEVANCE|TRANSLATE|SMALLTALK|UNSAFE","language":"<iso639-1>","confidence":0-1}. No prose.',
      prompt: message,
    });
    const parsed = JSON.parse(text.slice(text.indexOf("{"), text.lastIndexOf("}") + 1));
    const intent = parsed.intent as Intent;
    if (!INTENT_KEYWORDS[intent]) return local;
    return {
      intent,
      language: typeof parsed.language === "string" ? parsed.language : local.language,
      confidence: typeof parsed.confidence === "number" ? parsed.confidence : 0.7,
    };
  } catch (e) {
    logError(e, { where: "classifyIntent" });
    return local;
  }
}

/**
 * Rephrase a grounded, deterministic answer fluently in the target language.
 * The FACTS come from our tools (RAG/rules) — Groq only improves wording. If
 * Groq is unavailable, the deterministic text is returned unchanged.
 */
export async function phraseAnswer(opts: {
  grounded: string;
  language: string;
  tone?: string;
}): Promise<string> {
  if (!groqClient) return opts.grounded;
  try {
    const { text } = await generateText({
      model: groqClient(env.groqModelReasoning),
      temperature: 0.3,
      system: `You are SETU, a warm, respectful Indian civic assistant. Rewrite the given facts as a natural, spoken answer in language code "${opts.language}". Rules: keep EVERY fact exactly; invent nothing; 2-4 short sentences; end with one clear next step; no markdown. ${opts.tone ?? ""}`,
      prompt: opts.grounded,
    });
    return text.trim() || opts.grounded;
  } catch (e) {
    logError(e, { where: "phraseAnswer" });
    return opts.grounded;
  }
}

export interface Transcription {
  text: string;
  language: string;
}

/** Transcribe audio via Groq Whisper. Stub returns a fixed transcript in tests. */
export async function transcribeAudio(
  audio: Buffer,
  filename = "audio.webm",
): Promise<Transcription> {
  if (!capabilities.groq) {
    // Deterministic stub for CI/local demo without a key.
    return { text: "mujhe ghar ke liye sarkari yojana chahiye", language: "hi" };
  }
  try {
    const form = new FormData();
    form.append("file", new Blob([new Uint8Array(audio)]), filename);
    form.append("model", env.groqModelStt);
    form.append("response_format", "verbose_json");
    const res = await fetch("https://api.groq.com/openai/v1/audio/transcriptions", {
      method: "POST",
      headers: { Authorization: `Bearer ${env.groqApiKey}` },
      body: form,
    });
    if (!res.ok) throw new Error(`groq_stt_${res.status}`);
    const data = (await res.json()) as { text?: string; language?: string };
    return {
      text: (data.text ?? "").trim(),
      language: data.language ? languageToIso(data.language) : "en",
    };
  } catch (e) {
    logError(e, { where: "transcribeAudio" });
    return { text: "", language: "en" };
  }
}

export interface VisionResult {
  category: string;
  description: string;
  severity: "low" | "medium" | "high" | "critical";
}

/** Analyze a complaint photo via Groq vision. Stub returns a pothole finding. */
export async function analyzeImage(imageUrl: string): Promise<VisionResult> {
  if (!groqClient) {
    return {
      category: "roads",
      description: "A visible pothole on a public road surface.",
      severity: "high",
    };
  }
  try {
    const { text } = await generateText({
      model: groqClient(env.groqModelVision),
      temperature: 0.1,
      messages: [
        {
          role: "user",
          content: [
            {
              type: "text",
              text: 'Describe this civic complaint photo. Reply ONLY JSON: {"category":"<one word>","description":"<one sentence>","severity":"low|medium|high|critical"}.',
            },
            {
              type: "image",
              image: new URL(imageUrl.startsWith("/") ? `http://localhost:3000${imageUrl}` : imageUrl),
            },
          ],
        },
      ],
    });
    const parsed = JSON.parse(text.slice(text.indexOf("{"), text.lastIndexOf("}") + 1));
    return {
      category: String(parsed.category ?? "other"),
      description: String(parsed.description ?? ""),
      severity: ["low", "medium", "high", "critical"].includes(parsed.severity)
        ? parsed.severity
        : "medium",
    };
  } catch (e) {
    logError(e, { where: "analyzeImage" });
    return { category: "other", description: "", severity: "medium" };
  }
}

function languageToIso(name: string): string {
  const map: Record<string, string> = {
    english: "en",
    hindi: "hi",
    marathi: "mr",
    tamil: "ta",
    bengali: "bn",
    telugu: "te",
    gujarati: "gu",
    kannada: "kn",
    malayalam: "ml",
    punjabi: "pa",
  };
  return map[name.toLowerCase()] ?? name.slice(0, 2).toLowerCase();
}

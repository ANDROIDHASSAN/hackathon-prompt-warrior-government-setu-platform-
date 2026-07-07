/**
 * Typed environment access + capability flags.
 *
 * SETU is designed to run with ZERO keys: every capability flag below simply
 * reports whether a real provider is configured. When false, callers fall back
 * to a deterministic stub / in-memory implementation. `SETU_TEST_MODE=true`
 * forces every provider into stub mode regardless of keys (used by CI + load
 * tests) — see claude.md §11.
 */

function str(name: string, fallback = ""): string {
  const v = process.env[name];
  return v === undefined || v === null ? fallback : v;
}

function present(name: string): boolean {
  const v = process.env[name];
  return typeof v === "string" && v.trim().length > 0;
}

export const env = {
  appUrl: str("NEXT_PUBLIC_APP_URL", "http://localhost:3000"),
  nodeEnv: str("NODE_ENV", "development"),

  groqApiKey: str("GROQ_API_KEY"),
  groqModelReasoning: str("GROQ_MODEL_REASONING", "llama-3.3-70b-versatile"),
  groqModelFast: str("GROQ_MODEL_FAST", "llama-3.1-8b-instant"),
  groqModelVision: str("GROQ_MODEL_VISION", "llama-4-scout-17b-16e-instruct"),
  groqModelStt: str("GROQ_MODEL_STT", "whisper-large-v3-turbo"),

  elevenLabsApiKey: str("ELEVENLABS_API_KEY"),
  // Default: "Adam" — a deep, warm male voice; multilingual model handles Indic.
  elevenLabsVoiceId: str("ELEVENLABS_VOICE_ID", "pNInz6obpgDQGcFmaJgB"),
  elevenLabsModel: str("ELEVENLABS_MODEL", "eleven_multilingual_v2"),

  bhashiniUserId: str("BHASHINI_USER_ID"),
  bhashiniApiKey: str("BHASHINI_API_KEY"),
  bhashiniInferenceKey: str("BHASHINI_INFERENCE_KEY"),
  bhashiniPipelineId: str("BHASHINI_PIPELINE_ID"),

  embeddingsProvider: str("EMBEDDINGS_PROVIDER", "local"),
  jinaApiKey: str("JINA_API_KEY"),
  googleEmbeddingsApiKey: str("GOOGLE_EMBEDDINGS_API_KEY"),

  mongoUri: str("MONGODB_URI"),
  mongoDb: str("MONGODB_DB", "setu"),
  atlasVectorIndex: str("ATLAS_VECTOR_INDEX", "schemes_vector"),

  upstashUrl: str("UPSTASH_REDIS_REST_URL"),
  upstashToken: str("UPSTASH_REDIS_REST_TOKEN"),

  authSecret: str("AUTH_SECRET"),

  apiSetuClientId: str("APISETU_CLIENT_ID"),
  apiSetuApiKey: str("APISETU_API_KEY"),
  digilockerSandbox: str("DIGILOCKER_SANDBOX", "true") === "true",

  cloudinaryUrl: str("CLOUDINARY_URL"),
  cronSecret: str("CRON_SECRET"),
} as const;

/** Global stub switch. When true, ALL providers use deterministic stubs. */
export const isTestMode = str("SETU_TEST_MODE", "false") === "true";

/** Per-provider capability flags. A flag is only "live" when not in test mode. */
export const capabilities = {
  get groq() {
    return !isTestMode && present("GROQ_API_KEY");
  },
  get elevenLabs() {
    return !isTestMode && present("ELEVENLABS_API_KEY");
  },
  get bhashini() {
    return (
      !isTestMode &&
      present("BHASHINI_INFERENCE_KEY") &&
      present("BHASHINI_PIPELINE_ID")
    );
  },
  get mongo() {
    return !isTestMode && present("MONGODB_URI");
  },
  get upstash() {
    return (
      !isTestMode &&
      present("UPSTASH_REDIS_REST_URL") &&
      present("UPSTASH_REDIS_REST_TOKEN")
    );
  },
  get digilocker() {
    return !isTestMode && present("APISETU_API_KEY");
  },
  get jina() {
    return !isTestMode && present("JINA_API_KEY");
  },
  get google() {
    return !isTestMode && present("GOOGLE_EMBEDDINGS_API_KEY");
  },
} as const;

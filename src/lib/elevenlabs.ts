/**
 * ElevenLabs TTS with automatic browser-SpeechSynthesis fallback (claude.md §6).
 * When no key / quota hit / error, `synthesizeSpeech` returns { fallback: true }
 * and the client speaks the text with the Web Speech API — invisibly to the user.
 */
import { env, capabilities } from "./env";
import { logError } from "./errors";

export type SpeechResult =
  | { fallback: true; reason: string }
  | { fallback: false; audio: ArrayBuffer; contentType: string };

export async function synthesizeSpeech(
  text: string,
  _language = "en",
): Promise<SpeechResult> {
  if (!capabilities.elevenLabs) {
    return { fallback: true, reason: "no_key" };
  }
  try {
    const res = await fetch(
      `https://api.elevenlabs.io/v1/text-to-speech/${env.elevenLabsVoiceId}`,
      {
        method: "POST",
        headers: {
          "xi-api-key": env.elevenLabsApiKey,
          "Content-Type": "application/json",
          Accept: "audio/mpeg",
        },
        body: JSON.stringify({
          text,
          model_id: env.elevenLabsModel,
          voice_settings: { stability: 0.5, similarity_boost: 0.75 },
        }),
      },
    );
    if (!res.ok) {
      // 401 (bad key) / 429 (quota) → silent fallback.
      return { fallback: true, reason: `elevenlabs_${res.status}` };
    }
    const audio = await res.arrayBuffer();
    return { fallback: false, audio, contentType: "audio/mpeg" };
  } catch (e) {
    logError(e, { where: "synthesizeSpeech" });
    return { fallback: true, reason: "error" };
  }
}

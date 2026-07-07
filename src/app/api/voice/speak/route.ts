import { z } from "zod";
import { guardPost, json, handleRouteError } from "@/lib/http";
import { synthesizeSpeech } from "@/lib/elevenlabs";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const SpeakInput = z.object({
  text: z.string().min(1).max(2000),
  language: z.string().max(10).default("en"),
});

export async function POST(req: Request) {
  const guard = await guardPost(req, SpeakInput, { tag: "speak", limit: 40 });
  if (!guard.ok) return guard.res;
  try {
    const result = await synthesizeSpeech(guard.data.text, guard.data.language);
    if (result.fallback) {
      // Client falls back to the browser SpeechSynthesis API (invisibly).
      return json({ fallback: true, reason: result.reason });
    }
    return new Response(result.audio, {
      status: 200,
      headers: {
        "Content-Type": result.contentType,
        "Cache-Control": "no-store",
      },
    });
  } catch (e) {
    return handleRouteError(e);
  }
}

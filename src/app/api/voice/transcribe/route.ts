import { errorJson, json, handleRouteError } from "@/lib/http";
import { rateLimit, getClientIp } from "@/lib/ratelimit";
import { transcribeAudio } from "@/lib/groq";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_BYTES = 8 * 1024 * 1024; // 8 MB audio cap.

export async function POST(req: Request) {
  const ip = getClientIp(req);
  if (!rateLimit(`transcribe:${ip}`, 15).success) {
    return errorJson("rate_limited", 429);
  }
  try {
    const form = await req.formData();
    const file = form.get("audio");
    if (!(file instanceof Blob)) {
      return errorJson("no_audio", 400);
    }
    if (file.size > MAX_BYTES) {
      return errorJson("audio_too_large", 413);
    }
    const buffer = Buffer.from(await file.arrayBuffer());
    const result = await transcribeAudio(buffer);
    return json(result);
  } catch (e) {
    return handleRouteError(e);
  }
}

import { z } from "zod";
import { guardPost, json, handleRouteError, errorJson } from "@/lib/http";
import { rateLimit, getClientIp } from "@/lib/ratelimit";
import { categorizeAndRoute } from "@/lib/routing";
import { fileComplaint, listComplaints } from "@/lib/store";
import { analyzeImage } from "@/lib/groq";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const FileInput = z.object({
  text: z.string().min(3).max(2000),
  userId: z.string().max(64).optional(),
  media: z.string().url().max(2048).optional(),
  language: z.string().max(10).default("en"),
  geo: z.object({ lat: z.number(), lng: z.number() }).optional(),
});

/** File a complaint. Deterministic routing; vision severity if a photo is sent. */
export async function POST(req: Request) {
  const guard = await guardPost(req, FileInput, { tag: "complaint-file", limit: 10 });
  if (!guard.ok) return guard.res;
  try {
    const { text, media } = guard.data;
    const routing = categorizeAndRoute(text);
    const severityFromVision = media ? (await analyzeImage(media)).severity : undefined;
    const complaint = fileComplaint({
      rawText: text,
      department: routing.department,
      departmentId: routing.departmentId,
      category: routing.category,
      priority: routing.priority,
      language: guard.data.language,
      userId: guard.data.userId,
      mediaUrl: media,
      severityFromVision,
      geo: guard.data.geo,
    });
    return json({ complaint, routing }, 201);
  } catch (e) {
    return handleRouteError(e);
  }
}

/** List complaints (optionally by userId). */
export function GET(req: Request) {
  const ip = getClientIp(req);
  if (!rateLimit(`complaint-list:${ip}`, 60).success) return errorJson("rate_limited", 429);
  try {
    const userId = new URL(req.url).searchParams.get("userId") ?? undefined;
    return json({ complaints: listComplaints(userId) });
  } catch (e) {
    return handleRouteError(e);
  }
}

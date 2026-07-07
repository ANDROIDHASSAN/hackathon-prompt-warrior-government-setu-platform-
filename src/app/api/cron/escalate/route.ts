import { json, errorJson, handleRouteError } from "@/lib/http";
import { env } from "@/lib/env";
import { escalateOverdue } from "@/lib/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Vercel Cron target — escalates complaints past their SLA (spec §6.4, §16).
 *  Protected by CRON_SECRET (Authorization: Bearer <secret>). */
export function GET(req: Request) {
  const auth = req.headers.get("authorization") ?? "";
  const expected = env.cronSecret ? `Bearer ${env.cronSecret}` : null;
  // If no secret configured, allow only in non-production for local testing.
  if (expected && auth !== expected) return errorJson("unauthorized", 401);
  if (!expected && env.nodeEnv === "production") return errorJson("unauthorized", 401);
  try {
    const escalated = escalateOverdue();
    return json({ ok: true, escalated });
  } catch (e) {
    return handleRouteError(e);
  }
}

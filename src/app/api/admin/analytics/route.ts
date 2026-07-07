import { json, errorJson, handleRouteError } from "@/lib/http";
import { requireAdmin, readSessionFromRequest } from "@/lib/auth";
import { analytics, recentAgentLogs } from "@/lib/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export function GET(req: Request) {
  if (!requireAdmin(req)) return errorJson("forbidden", 403);
  try {
    const session = readSessionFromRequest(req);
    return json({
      analytics: analytics(),
      recentLogs: recentAgentLogs(20),
      session: session ? { role: session.role, name: session.sub } : null,
    });
  } catch (e) {
    return handleRouteError(e);
  }
}

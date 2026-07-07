import { json, errorJson, handleRouteError } from "@/lib/http";
import { rateLimit, getClientIp } from "@/lib/ratelimit";
import { getComplaint } from "@/lib/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  req: Request,
  { params }: { params: Promise<{ trackingId: string }> },
) {
  const ip = getClientIp(req);
  if (!rateLimit(`complaint-get:${ip}`, 60).success) return errorJson("rate_limited", 429);
  try {
    const { trackingId } = await params;
    const complaint = getComplaint(trackingId);
    if (!complaint) return errorJson("not_found", 404);
    return json({ complaint });
  } catch (e) {
    return handleRouteError(e);
  }
}

import { json, errorJson, handleRouteError } from "@/lib/http";
import { rateLimit, getClientIp } from "@/lib/ratelimit";
import { getServiceById, getServices, findService } from "@/lib/corpus";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** GET /api/documents/requirements?serviceId=birth-certificate  (or ?query=...) */
export function GET(req: Request) {
  const ip = getClientIp(req);
  if (!rateLimit(`documents:${ip}`, 60).success) return errorJson("rate_limited", 429);
  try {
    const url = new URL(req.url);
    const serviceId = url.searchParams.get("serviceId");
    const query = url.searchParams.get("query");

    if (!serviceId && !query) {
      return json({ services: getServices().map((s) => ({ serviceId: s.serviceId, name: s.name })) });
    }
    const service = serviceId ? getServiceById(serviceId) : findService(query ?? "");
    if (!service) return errorJson("service_not_found", 404);
    return json({ service });
  } catch (e) {
    return handleRouteError(e);
  }
}

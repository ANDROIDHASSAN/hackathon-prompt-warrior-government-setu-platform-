import { json, errorJson, handleRouteError } from "@/lib/http";
import { requireAdmin } from "@/lib/auth";
import { listComplaints } from "@/lib/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export function GET(req: Request) {
  if (!requireAdmin(req)) return errorJson("forbidden", 403);
  try {
    return json({ complaints: listComplaints() });
  } catch (e) {
    return handleRouteError(e);
  }
}

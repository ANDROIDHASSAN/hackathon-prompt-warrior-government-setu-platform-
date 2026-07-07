import { json, errorJson, handleRouteError } from "@/lib/http";
import { requireAdmin } from "@/lib/auth";
import { listComplaints, updateComplaintStatus } from "@/lib/store";
import type { ComplaintStatus } from "@/lib/types";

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

export async function PATCH(req: Request) {
  if (!requireAdmin(req)) return errorJson("forbidden", 403);
  try {
    const body = await req.json();
    const { trackingId, status, note } = body;
    if (!trackingId || !status) {
      return errorJson("bad_request", 400);
    }
    const updated = updateComplaintStatus(
      trackingId,
      status as ComplaintStatus,
      note || `Status updated to ${status}.`
    );
    if (!updated) {
      return errorJson("not_found", 404);
    }
    return json({ complaint: updated });
  } catch (e) {
    return handleRouteError(e);
  }
}

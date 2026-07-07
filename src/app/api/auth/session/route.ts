import { readSessionFromRequest } from "@/lib/auth";
import { json } from "@/lib/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const session = readSessionFromRequest(req);
  return json({
    session: session ? { role: session.role, name: session.sub } : null,
  });
}

import { z } from "zod";
import { guardPost, json, handleRouteError } from "@/lib/http";
import { createSession, sessionCookieHeader, SESSION_COOKIE } from "@/lib/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Demo sign-in: issues a signed role cookie. Stands in for Auth.js/Google OTP
// so the officer dashboard's RBAC can be demonstrated end-to-end.
const DemoInput = z.object({
  role: z.enum(["citizen", "admin", "super-admin"]),
  name: z.string().max(64).default("Demo User"),
});

export async function POST(req: Request) {
  const guard = await guardPost(req, DemoInput, { tag: "auth", limit: 20 });
  if (!guard.ok) return guard.res;
  try {
    const token = createSession(guard.data.role, guard.data.name);
    const res = json({ ok: true, role: guard.data.role });
    res.headers.set("Set-Cookie", sessionCookieHeader(token));
    return res;
  } catch (e) {
    return handleRouteError(e);
  }
}

export function DELETE() {
  const res = json({ ok: true });
  res.headers.set(
    "Set-Cookie",
    `${SESSION_COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`,
  );
  return res;
}

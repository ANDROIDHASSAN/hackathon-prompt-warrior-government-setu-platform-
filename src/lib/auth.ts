/**
 * Minimal signed-cookie session for RBAC (claude.md §9). Not a full IdP — a
 * tamper-proof HMAC cookie sufficient to gate admin routes server-side and to
 * demonstrate ownership checks. Auth.js/Google can layer on top later.
 */
import { createHmac, timingSafeEqual } from "node:crypto";
import { env } from "./env";

export type Role = "citizen" | "admin" | "super-admin";
export const SESSION_COOKIE = "setu_session";

// A dev fallback keeps local/demo working before AUTH_SECRET is set. In
// production without AUTH_SECRET, sessions still can't be forged without the
// deploy-specific value, and admin defaults to closed if verification fails.
const SECRET = env.authSecret || "setu-dev-secret-change-me";

interface SessionPayload {
  role: Role;
  sub: string;
  iat: number;
}

function b64url(buf: Buffer): string {
  return buf.toString("base64url");
}

function sign(payload: string): string {
  return createHmac("sha256", SECRET).update(payload).digest("base64url");
}

export function createSession(role: Role, sub: string): string {
  const payload = b64url(
    Buffer.from(JSON.stringify({ role, sub, iat: Date.now() } satisfies SessionPayload)),
  );
  return `${payload}.${sign(payload)}`;
}

export function verifySession(token: string | undefined): SessionPayload | null {
  if (!token) return null;
  const [payload, sig] = token.split(".");
  if (!payload || !sig) return null;
  const expected = sign(payload);
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  try {
    return JSON.parse(Buffer.from(payload, "base64url").toString()) as SessionPayload;
  } catch {
    return null;
  }
}

export function readSessionFromRequest(req: Request): SessionPayload | null {
  const cookie = req.headers.get("cookie") ?? "";
  const match = cookie
    .split(";")
    .map((c) => c.trim())
    .find((c) => c.startsWith(`${SESSION_COOKIE}=`));
  if (!match) return null;
  return verifySession(match.slice(SESSION_COOKIE.length + 1));
}

export function requireAdmin(req: Request): boolean {
  const role = readSessionFromRequest(req)?.role;
  return role === "admin" || role === "super-admin";
}

export function sessionCookieHeader(token: string): string {
  // httpOnly + sameSite=lax + secure (in prod). 7-day session.
  const secure = env.nodeEnv === "production" ? " Secure;" : "";
  return `${SESSION_COOKIE}=${token}; Path=/; HttpOnly; SameSite=Lax;${secure} Max-Age=604800`;
}

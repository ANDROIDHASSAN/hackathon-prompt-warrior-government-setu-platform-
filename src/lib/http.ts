/**
 * Route-handler helpers: JSON responses + a standard guard pipeline
 * (rate-limit → Zod-validate) per claude.md §6.
 */
import { z } from "zod";
import { NextResponse } from "next/server";
import { rateLimit, getClientIp } from "./ratelimit";
import { logError } from "./errors";

export function json<T>(data: T, status = 200): NextResponse {
  return NextResponse.json(data, { status });
}

export function errorJson(code: string, status: number, extra?: object): NextResponse {
  return NextResponse.json({ error: code, ...extra }, { status });
}

interface GuardOptions {
  limit?: number;
  windowMs?: number;
  tag: string;
}

/**
 * Standard POST guard: rate-limit by IP+tag, then Zod-parse the JSON body.
 * Returns either a ready-to-send error response or the parsed data.
 */
export async function guardPost<S extends z.ZodTypeAny>(
  req: Request,
  schema: S,
  opts: GuardOptions,
): Promise<{ ok: true; data: z.infer<S> } | { ok: false; res: NextResponse }> {
  const ip = getClientIp(req);
  const rl = rateLimit(`${opts.tag}:${ip}`, opts.limit ?? 30, opts.windowMs);
  if (!rl.success) {
    return { ok: false, res: errorJson("rate_limited", 429) };
  }
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return { ok: false, res: errorJson("invalid_json", 400) };
  }
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return {
      ok: false,
      res: errorJson("invalid_input", 400, { issues: parsed.error.issues }),
    };
  }
  return { ok: true, data: parsed.data };
}

export function handleRouteError(e: unknown): NextResponse {
  logError(e, { where: "route" });
  return errorJson("internal", 500);
}

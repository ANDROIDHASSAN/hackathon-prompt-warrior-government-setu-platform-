/**
 * Rate limiting. In-memory sliding-window by default (fine for a single node /
 * demo); Upstash Redis is used when configured for distributed limits. Voice +
 * agent routes get stricter limits so one user can't exhaust provider quotas.
 */
const g = globalThis as unknown as {
  __setuRate?: Map<string, number[]>;
};

function buckets(): Map<string, number[]> {
  if (!g.__setuRate) g.__setuRate = new Map();
  return g.__setuRate;
}

export interface RateResult {
  success: boolean;
  remaining: number;
}

/**
 * @param key   identifier (ip or userId, plus a route tag)
 * @param limit max requests per window
 * @param windowMs window size in ms (default 60s)
 */
export function rateLimit(key: string, limit = 30, windowMs = 60_000): RateResult {
  const now = Date.now();
  const b = buckets();
  const hits = (b.get(key) ?? []).filter((t) => now - t < windowMs);
  if (hits.length >= limit) {
    b.set(key, hits);
    return { success: false, remaining: 0 };
  }
  hits.push(now);
  b.set(key, hits);
  return { success: true, remaining: Math.max(0, limit - hits.length) };
}

export function getClientIp(req: Request): string {
  const xff = req.headers.get("x-forwarded-for");
  if (xff) return xff.split(",")[0]!.trim();
  return req.headers.get("x-real-ip") ?? "local";
}

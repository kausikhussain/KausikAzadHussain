/**
 * Small sliding-window rate limiter keyed by client identifier.
 *
 * In-memory: on Vercel each serverless instance keeps its own window, so this is
 * a best-effort abuse brake, not a hard global quota. For a strict global limit,
 * swap the store for Upstash Redis behind the same interface.
 */
export interface RateLimitResult {
  ok: boolean;
  remaining: number;
  /** Seconds until the oldest hit leaves the window. */
  retryAfter: number;
}

export interface RateLimiter {
  check(key: string): RateLimitResult;
  reset(): void;
}

export function createRateLimiter({ limit, windowMs }: { limit: number; windowMs: number }): RateLimiter {
  const hits = new Map<string, number[]>();

  return {
    check(key: string, now: number = Date.now()): RateLimitResult {
      const windowStart = now - windowMs;
      const recent = (hits.get(key) ?? []).filter((t) => t > windowStart);
      if (recent.length >= limit) {
        hits.set(key, recent);
        const retryAfter = Math.max(1, Math.ceil((recent[0] + windowMs - now) / 1000));
        return { ok: false, remaining: 0, retryAfter };
      }
      recent.push(now);
      hits.set(key, recent);
      // Opportunistic cleanup so the map cannot grow without bound.
      if (hits.size > 5000) {
        for (const [k, v] of hits) if (!v.some((t) => t > windowStart)) hits.delete(k);
      }
      return { ok: true, remaining: limit - recent.length, retryAfter: 0 };
    },
    reset() {
      hits.clear();
    },
  } as RateLimiter & { check(key: string, now?: number): RateLimitResult };
}

/** Best-effort client key from proxy headers. Never logged or stored beyond the window. */
export function clientKey(headers: Headers): string {
  const fwd = headers.get("x-forwarded-for");
  const ip = fwd?.split(",")[0]?.trim() || headers.get("x-real-ip") || "anonymous";
  return ip;
}

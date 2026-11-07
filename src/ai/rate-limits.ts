/**
 * Rate limiters for POST /api/kai (per client key, per server instance).
 * Kept outside the route module because Next.js route files may only export handlers/config.
 */
import { createRateLimiter } from "@/lib/rate-limit";

/** Short burst brake: 6 questions per 30 seconds. */
export const kaiBurstLimiter = createRateLimiter({ limit: 6, windowMs: 30_000 });
/** Sustained brake: 30 questions per 10 minutes. */
export const kaiSustainedLimiter = createRateLimiter({ limit: 30, windowMs: 10 * 60_000 });

/** Test helper. */
export function resetKaiRateLimits(): void {
  kaiBurstLimiter.reset();
  kaiSustainedLimiter.reset();
}

import { dbConnect } from "@/lib/db";
import RateLimit from "@/models/RateLimit";

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSec: number;
}

/**
 * Fixed-window rate limiter backed by Mongo. `key` should already include
 * the scope (e.g. "register:1.2.3.4" or "login:user@example.com") — this
 * function doesn't namespace on its own.
 *
 * Not perfectly atomic across two requests racing to open the same fresh
 * window (both can land on count=1 instead of 1+2), which is an acceptable
 * trade-off for an abuse guard at this app's scale.
 */
export async function checkRateLimit(
  key: string,
  limit: number,
  windowMs: number
): Promise<RateLimitResult> {
  await dbConnect();
  const now = new Date();

  const bumped = await RateLimit.findOneAndUpdate(
    { key, resetAt: { $gt: now } },
    { $inc: { count: 1 } },
    { new: true }
  ).lean<{ count: number; resetAt: Date } | null>();

  if (bumped) {
    const retryAfterSec = Math.max(
      0,
      Math.ceil((bumped.resetAt.getTime() - now.getTime()) / 1000)
    );
    return {
      allowed: bumped.count <= limit,
      remaining: Math.max(0, limit - bumped.count),
      retryAfterSec,
    };
  }

  const resetAt = new Date(now.getTime() + windowMs);
  await RateLimit.updateOne(
    { key },
    { $set: { count: 1, resetAt } },
    { upsert: true }
  );
  return {
    allowed: true,
    remaining: Math.max(0, limit - 1),
    retryAfterSec: Math.ceil(windowMs / 1000),
  };
}

/** Best-effort client IP from proxy headers (Vercel sets x-forwarded-for). */
export function getClientIp(req: {
  headers?: Headers | Record<string, unknown> | null;
}): string {
  const headers = req.headers;
  if (!headers) return "unknown";

  const get = (name: string): string | null => {
    if (headers instanceof Headers) return headers.get(name);
    const v = (headers as Record<string, unknown>)[name] ?? (headers as Record<string, unknown>)[name.toLowerCase()];
    if (Array.isArray(v)) return v[0] ?? null;
    return typeof v === "string" ? v : null;
  };

  const forwarded = get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0].trim();
  return get("x-real-ip") || "unknown";
}

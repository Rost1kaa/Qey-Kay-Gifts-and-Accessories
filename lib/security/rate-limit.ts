interface RateLimitRecord {
  count: number;
  windowStart: number;
}

const buckets = new Map<string, RateLimitRecord>();

export function checkRateLimit(
  key: string,
  options: { windowMs: number; maxRequests: number } = { windowMs: 60_000, maxRequests: 60 },
) {
  const now = Date.now();
  const existing = buckets.get(key);

  if (!existing || now - existing.windowStart >= options.windowMs) {
    buckets.set(key, { count: 1, windowStart: now });
    return { allowed: true, remaining: options.maxRequests - 1 };
  }

  if (existing.count >= options.maxRequests) {
    return { allowed: false, remaining: 0 };
  }

  existing.count += 1;
  buckets.set(key, existing);
  return { allowed: true, remaining: options.maxRequests - existing.count };
}

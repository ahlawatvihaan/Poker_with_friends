export interface FixedWindowOptions {
  /** Allowed attempts inside one window. */
  limit: number;
  /** Window length in milliseconds. */
  windowMs: number;
  /** How long to block once the limit is exceeded. Defaults to one window. */
  blockMs?: number;
}

export interface RateLimitResult {
  allowed: boolean;
  /** Milliseconds until the caller may try again; 0 when allowed. */
  retryAfterMs: number;
}

interface Entry {
  windowStartedAt: number;
  count: number;
  blockedUntil: number;
}

/**
 * Small in-memory fixed-window limiter for a single server instance. It is
 * intentionally not a distributed limiter; move it to Redis when the server is
 * scaled beyond one process.
 */
export function createRateLimiter(options: FixedWindowOptions) {
  const { limit, windowMs, blockMs = windowMs } = options;
  const entries = new Map<string, Entry>();

  function blockedFor(key: string, now = Date.now()): number {
    const entry = entries.get(key);
    if (!entry) return 0;
    if (entry.blockedUntil <= now) return 0;
    return entry.blockedUntil - now;
  }

  function consume(key: string, now = Date.now()): RateLimitResult {
    const remainingBlock = blockedFor(key, now);
    if (remainingBlock > 0) {
      return { allowed: false, retryAfterMs: remainingBlock };
    }

    const entry = entries.get(key);
    if (!entry || now - entry.windowStartedAt >= windowMs) {
      entries.set(key, { windowStartedAt: now, count: 1, blockedUntil: 0 });
      return { allowed: true, retryAfterMs: 0 };
    }

    entry.count += 1;
    if (entry.count > limit) {
      entry.blockedUntil = now + blockMs;
      return { allowed: false, retryAfterMs: blockMs };
    }

    return { allowed: true, retryAfterMs: 0 };
  }

  function reset(key: string): void {
    entries.delete(key);
  }

  function prune(now = Date.now()): void {
    for (const [key, entry] of entries) {
      const expired =
        now - entry.windowStartedAt >= windowMs && entry.blockedUntil <= now;
      if (expired) entries.delete(key);
    }
  }

  function size(): number {
    return entries.size;
  }

  return { blockedFor, consume, reset, prune, size };
}

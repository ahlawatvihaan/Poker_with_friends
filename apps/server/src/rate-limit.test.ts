import { describe, expect, it } from 'vitest';
import { createRateLimiter } from './rate-limit.js';

describe('createRateLimiter', () => {
  it('allows attempts up to the limit', () => {
    const limiter = createRateLimiter({ limit: 3, windowMs: 1_000 });
    const now = 10_000;

    expect(limiter.consume('ip', now).allowed).toBe(true);
    expect(limiter.consume('ip', now).allowed).toBe(true);
    expect(limiter.consume('ip', now).allowed).toBe(true);
  });

  it('blocks the attempt after the limit and reports a retry delay', () => {
    const limiter = createRateLimiter({
      limit: 2,
      windowMs: 1_000,
      blockMs: 5_000,
    });
    const now = 10_000;

    limiter.consume('ip', now);
    limiter.consume('ip', now);

    const blocked = limiter.consume('ip', now);
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterMs).toBe(5_000);
    expect(limiter.blockedFor('ip', now)).toBe(5_000);
  });

  it('keeps separate buckets per key', () => {
    const limiter = createRateLimiter({ limit: 1, windowMs: 1_000 });
    const now = 10_000;

    expect(limiter.consume('a', now).allowed).toBe(true);
    expect(limiter.consume('a', now).allowed).toBe(false);
    expect(limiter.consume('b', now).allowed).toBe(true);
  });

  it('starts a fresh window after the window elapses', () => {
    const limiter = createRateLimiter({ limit: 1, windowMs: 1_000 });
    const now = 10_000;

    expect(limiter.consume('ip', now).allowed).toBe(true);
    expect(limiter.consume('ip', now).allowed).toBe(false);
    expect(limiter.consume('ip', now + 1_001).allowed).toBe(true);
  });

  it('clears a key on reset', () => {
    const limiter = createRateLimiter({ limit: 1, windowMs: 1_000 });
    const now = 10_000;

    limiter.consume('ip', now);
    limiter.reset('ip');
    expect(limiter.consume('ip', now).allowed).toBe(true);
  });

  it('prunes expired keys without dropping active blocks', () => {
    const limiter = createRateLimiter({
      limit: 1,
      windowMs: 1_000,
      blockMs: 10_000,
    });
    const now = 10_000;

    limiter.consume('expired', now);
    limiter.consume('blocked', now);
    limiter.consume('blocked', now);

    limiter.prune(now + 2_000);
    expect(limiter.size()).toBe(1);
    expect(limiter.blockedFor('blocked', now + 2_000)).toBeGreaterThan(0);
  });
});

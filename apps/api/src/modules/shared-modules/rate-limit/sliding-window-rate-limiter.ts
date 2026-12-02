import { Injectable } from '@nestjs/common';

type RateBucket = {
  timestamps: number[];
};

const DEFAULT_WINDOW_MS = 60_000;

/**
 * In-memory rolling-window limiter. Keys are opaque (`user:<id>`,
 * `anon:<id>`, `ip:<ip>`). Resets on process restart; fine for abuse
 * throttling, not durable quotas.
 *
 * Window length is fixed on the class — a constructor `number` would make Nest
 * try to inject `Number` and fail AnalyticsModule boot.
 *
 * Idle keys are dropped on a lazy sweep (at most once per window) so anonymous
 * and IP keys cannot accumulate for the life of the process.
 */
@Injectable()
export class SlidingWindowRateLimiter {
  private readonly buckets = new Map<string, RateBucket>();
  private readonly windowMs = DEFAULT_WINDOW_MS;
  private lastSweepAt = 0;

  /**
   * Records one attempt. Returns false when the key has already hit `limit`
   * inside the current window.
   */
  tryConsume(key: string, limit: number): boolean {
    const now = Date.now();
    this.sweepExpired(now);

    const bucket = this.buckets.get(key) ?? { timestamps: [] };
    bucket.timestamps = bucket.timestamps.filter(
      (stamp) => now - stamp < this.windowMs,
    );

    if (bucket.timestamps.length >= limit) {
      this.buckets.set(key, bucket);
      return false;
    }

    bucket.timestamps.push(now);
    this.buckets.set(key, bucket);
    return true;
  }

  /** Visible to tests: how many keys still hold a bucket. */
  retainedKeyCount(): number {
    return this.buckets.size;
  }

  private sweepExpired(now: number): void {
    if (now - this.lastSweepAt < this.windowMs) {
      return;
    }

    this.lastSweepAt = now;

    for (const [key, bucket] of this.buckets) {
      bucket.timestamps = bucket.timestamps.filter(
        (stamp) => now - stamp < this.windowMs,
      );
      if (bucket.timestamps.length === 0) {
        this.buckets.delete(key);
      }
    }
  }
}

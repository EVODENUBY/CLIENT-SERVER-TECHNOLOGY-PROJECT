import { describe, expect, it } from 'vitest';
import { deadlineRefetchInterval } from '../src/lib/deadlineRefresh';

describe('deadlineRefetchInterval', () => {
  it('does not schedule refetches without a valid deadline', () => {
    expect(deadlineRefetchInterval([])).toBe(false);
    expect(deadlineRefetchInterval([null, undefined, 'not-a-date'])).toBe(false);
  });

  it('refetches quickly when a deadline has already elapsed', () => {
    const past = new Date(Date.now() - 60_000).toISOString();
    expect(deadlineRefetchInterval([past])).toBe(1_000);
  });

  it('waits until the nearest deadline plus a small buffer', () => {
    const soon = new Date(Date.now() + 5_000).toISOString();
    const later = new Date(Date.now() + 60_000).toISOString();
    const interval = deadlineRefetchInterval([later, soon]);

    expect(interval).toBeGreaterThan(4_000);
    expect(interval).toBeLessThanOrEqual(6_000);
  });

  it('caps long waits so data is periodically refreshed', () => {
    const farAway = new Date(Date.now() + 5 * 60_000).toISOString();
    expect(deadlineRefetchInterval([farAway])).toBe(60_000);
  });
});

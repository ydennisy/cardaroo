import { describe, expect, it } from 'vitest';
import { shouldLoadAnalytics } from './analytics-helpers';

describe('shouldLoadAnalytics', () => {
  it('returns true for production with a gtag id', () => {
    expect(
      shouldLoadAnalytics({
        gtagId: 'G-1234567890',
        nodeEnv: 'production',
      })
    ).toBe(true);
  });

  it('returns false when gtag id is missing', () => {
    expect(
      shouldLoadAnalytics({
        gtagId: undefined,
        nodeEnv: 'production',
      })
    ).toBe(false);
  });

  it('returns false outside production', () => {
    expect(
      shouldLoadAnalytics({
        gtagId: 'G-1234567890',
        nodeEnv: 'development',
      })
    ).toBe(false);
  });
});

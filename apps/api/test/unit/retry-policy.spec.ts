import { describe, expect, it, vi } from 'vitest';
import {
  ProcessingError,
  isRetryable,
  retryDelaySeconds,
  safeProcessingError,
} from '../../src/retries/retry-policy';

describe('retry policy', () => {
  it('classifies retryable and non-retryable failures', () => {
    const retryable = new ProcessingError('TEMPORARY', 'temporary', 'RETRYABLE');
    const permanent = new ProcessingError('PERMANENT', 'permanent', 'NON_RETRYABLE');

    expect(isRetryable(retryable)).toBe(true);
    expect(isRetryable(permanent)).toBe(false);
    expect(safeProcessingError(permanent)).toMatchObject({ code: 'PERMANENT', retryable: false });
  });

  it('calculates bounded retry delays with jitter', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0);
    expect(retryDelaySeconds(1)).toBe(5);
    expect(retryDelaySeconds(2)).toBe(15);
    expect(retryDelaySeconds(99)).toBe(120);
    vi.restoreAllMocks();
  });
});

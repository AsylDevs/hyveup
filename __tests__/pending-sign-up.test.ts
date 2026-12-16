import { describe, expect, it } from '@jest/globals';

import { KEEP_MS, restorePending, RESUME_MS, shouldResume } from '@/lib/pendingSignUp';

const now = Date.UTC(2026, 11, 16, 2);
const pending = (ago: number) => ({ email: 'mia@example.com', type: 'user' as const, at: now - ago });

describe('a sign-up waiting for its code', () => {
  it('is kept for a day, and dropped when missing or damaged', () => {
    expect(restorePending(pending(KEEP_MS - 1), now)).toEqual(pending(KEEP_MS - 1));
    expect(restorePending(pending(KEEP_MS), now)).toBeNull();
    expect(restorePending(undefined, now)).toBeNull();
    expect(restorePending({ email: 'mia@example.com' } as never, now)).toBeNull();
  });

  it('opens the code step at a start only while the code is valid', () => {
    expect(shouldResume(pending(RESUME_MS - 1), now)).toBe(true);
    expect(shouldResume(pending(RESUME_MS), now)).toBe(false);
    expect(shouldResume(null, now)).toBe(false);
  });
});

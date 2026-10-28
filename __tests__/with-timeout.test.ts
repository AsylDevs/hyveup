import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';

import { TimeoutError, withTimeout } from '@/lib/withTimeout';

describe('withTimeout', () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });
  afterEach(() => {
    jest.useRealTimers();
  });

  it('passes an answer that arrives in time', async () => {
    await expect(withTimeout(Promise.resolve(42), 1000)).resolves.toBe(42);
  });

  it('passes an error that arrives in time', async () => {
    await expect(withTimeout(Promise.reject(new Error('offline')), 1000)).rejects.toThrow('offline');
  });

  it('gives up when there is no answer', async () => {
    const result = withTimeout(new Promise(() => {}), 1000);
    jest.advanceTimersByTime(1000);
    await expect(result).rejects.toBeInstanceOf(TimeoutError);
  });

  it('ignores an answer after the timeout', async () => {
    let answer: (value: number) => void = () => {};
    const result = withTimeout(new Promise<number>((resolve) => (answer = resolve)), 1000);
    jest.advanceTimersByTime(1000);
    answer(1);
    await expect(result).rejects.toBeInstanceOf(TimeoutError);
  });
});

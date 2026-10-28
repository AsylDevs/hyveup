/** Thrown by `withTimeout` when the answer takes too long. */
export class TimeoutError extends Error {
  constructor() {
    super('timeout');
    this.name = 'TimeoutError';
  }
}

/**
 * Rejects with a `TimeoutError` when `promise` has not settled after `ms` milliseconds, so a request
 * that hangs on a bad mobile network ends in an error the screen can offer "Erneut versuchen" for.
 */
export function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new TimeoutError()), ms);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (error: unknown) => {
        clearTimeout(timer);
        reject(error);
      },
    );
  });
}

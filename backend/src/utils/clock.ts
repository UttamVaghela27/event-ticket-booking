/**
 * Abstraction for reading the current time, enabling deterministic tests.
 */
export interface IClock {
  now(): Date;
}

/**
 * Production clock backed by system time.
 */
export class SystemClock implements IClock {
  now(): Date {
    return new Date();
  }
}

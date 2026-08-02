/**
 * purpose: Decide whether worker source jobs should be retried.
 * callers: worker queues and tests.
 * deps: None.
 * API: shouldRetrySource(attemptsMade) returns true before the third retry limit.
 * side effects: None.
 */
export const shouldRetrySource = (attemptsMade: number): boolean => attemptsMade < 3;

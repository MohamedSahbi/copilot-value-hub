/** Return the value, or fail the test with a clear message when it is missing. */
export function must<T>(value: T | null | undefined, what: string): T {
  if (value === null || value === undefined) throw new Error(`Test data missing: ${what}`);
  return value;
}

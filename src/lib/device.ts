// What this browser keeps (ADR-0022): only the handle and preferences, all under the `cvh:` prefix.
export const STORAGE_PREFIX = "cvh:";

/** Removes every `cvh:` key from this browser's local storage. Returns how many were removed. */
export function forgetThisDevice(storage: Storage = localStorage): number {
  try {
    const keys: string[] = [];
    for (let i = 0; i < storage.length; i++) {
      const k = storage.key(i);
      if (k?.startsWith(STORAGE_PREFIX)) keys.push(k);
    }
    keys.forEach((k) => storage.removeItem(k));
    return keys.length;
  } catch {
    return 0;
  }
}

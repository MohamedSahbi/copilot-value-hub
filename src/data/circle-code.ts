// One code per person for what leaves the Circle (ADR-0045). Inside the Circle people keep their handles and
// emails; a team pack sent on and a CSV export carry only codes (`send-on.ts`, B3b).
// The secret is made once per Circle, kept in the team pack the lead keeps, and never in the invite link,
// a pack sent on, or browser storage (ADR-0022).

const SECRET_BYTES = 32;
const SECRET = /^[0-9a-f]{64}$/;

const hex = (bytes: Uint8Array) => [...bytes].map((b) => b.toString(16).padStart(2, "0")).join("");

/** A new random secret for a Circle: 32 bytes as 64 hex characters. */
export function newSecret(): string {
  return hex(crypto.getRandomValues(new Uint8Array(SECRET_BYTES)));
}

/** The secret when it has the right form, else undefined. */
export function cleanSecret(x: unknown): string | undefined {
  return typeof x === "string" && SECRET.test(x) ? x : undefined;
}

/** Hex characters kept from the hash: 64 bits, short enough to fit where a handle goes, far too many to collide in a Circle. */
export const CODE_LENGTH = 16;

/**
 * The person's code: SHA-256 of the Circle's secret and the ID the person was first added with (trimmed, lowercase),
 * as hex, cut to `CODE_LENGTH`. The same ID and secret always give the same code, so history and tools line up.
 */
export async function personCode(secret: string, firstId: string): Promise<string> {
  const data = new TextEncoder().encode(`${secret}:${firstId.trim().toLowerCase()}`);
  return hex(new Uint8Array(await crypto.subtle.digest("SHA-256", data))).slice(0, CODE_LENGTH);
}

/**
 * The secret to keep after loading packs. One that was loaded before stays, so codes keep lining up (ADR-0045); one made
 * on this page and never loaded gives way to the first pack's. `other` is true when a pack had a different secret.
 * `replacedUsed` is true when the secret that gave way was already in a file saved from this page: that file's codes
 * no longer match, so the lead is told to save it again (PR #47 review round 2).
 */
export function pickSecret(cur: { secret?: string; secretMadeHere?: boolean; secretUsed?: boolean }, packSecrets: readonly string[]): { secret?: string; madeHere?: boolean; other: boolean; replacedUsed: boolean } {
  const loaded = cur.secret && !cur.secretMadeHere ? cur.secret : undefined;
  const secret = loaded ?? packSecrets[0] ?? cur.secret;
  return {
    secret, madeHere: secret === cur.secret ? cur.secretMadeHere : false, other: packSecrets.some((s) => s !== secret),
    replacedUsed: !!cur.secret && !!cur.secretUsed && secret !== cur.secret,
  };
}

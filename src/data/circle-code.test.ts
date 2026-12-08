import { describe, expect, it } from "vitest";
import { cleanSecret, newSecret, personCode } from "@/data/circle-code";

describe("codes for what leaves the Circle (ADR-0045)", () => {
  it("a secret is 32 random bytes as hex, different each time", () => {
    const a = newSecret();
    expect(a).toMatch(/^[0-9a-f]{64}$/);
    expect(newSecret()).not.toBe(a);
    expect(cleanSecret(a)).toBe(a);
    expect(cleanSecret("short")).toBeUndefined();
    expect(cleanSecret(42)).toBeUndefined();
  });
  it("a code is SHA-256 of the secret and the first ID, the same every time", async () => {
    const secret = "a".repeat(64);
    expect(await personCode(secret, "octocat")).toBe("db9ad0faf849db69c813a9f72c44effaa72257525e33afea7b91195c9a9e3608");
    expect(await personCode(secret, " OctoCat ")).toBe(await personCode(secret, "octocat"));
    expect(await personCode("b".repeat(64), "octocat")).not.toBe(await personCode(secret, "octocat"));
  });
});

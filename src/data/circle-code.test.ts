import { describe, expect, it } from "vitest";
import { cleanSecret, newSecret, personCode, pickSecret } from "@/data/circle-code";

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
    expect(await personCode(secret, "octocat")).toBe("db9ad0faf849db69");
    expect(await personCode(secret, " OctoCat ")).toBe(await personCode(secret, "octocat"));
    expect(await personCode("b".repeat(64), "octocat")).not.toBe(await personCode(secret, "octocat"));
  });
});

describe("which secret a page keeps", () => {
  const [a, b, c] = ["a", "b", "c"].map((x) => x.repeat(64));
  it("a loaded secret stays, and a different one in a pack is reported", () => {
    expect(pickSecret({ secret: a }, [b])).toEqual({ secret: a, madeHere: undefined, other: true, replacedUsed: false });
    expect(pickSecret({ secret: a }, [a])).toMatchObject({ secret: a, other: false });
  });
  it("a secret made on this page gives way to last month's pack", () => {
    expect(pickSecret({ secret: c, secretMadeHere: true }, [b])).toEqual({ secret: b, madeHere: false, other: false, replacedUsed: false });
  });
  it("says so when the secret that gives way was already in a saved file", () => {
    expect(pickSecret({ secret: c, secretMadeHere: true, secretUsed: true }, [b])).toMatchObject({ secret: b, replacedUsed: true });
    expect(pickSecret({ secret: c, secretMadeHere: true, secretUsed: true }, [])).toMatchObject({ secret: c, replacedUsed: false });
  });
  it("two packs with different secrets keep the first and report the other; none keeps the page's", () => {
    expect(pickSecret({}, [a, b])).toEqual({ secret: a, madeHere: false, other: true, replacedUsed: false });
    expect(pickSecret({ secret: c, secretMadeHere: true }, [])).toEqual({ secret: c, madeHere: true, other: false, replacedUsed: false });
  });
});

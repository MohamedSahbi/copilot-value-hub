import { describe, expect, it } from "vitest";
import { CIRCLE_NAME_MAX, audienceText, cleanCircleName, inviteLink, readInvite } from "@/data/circle";

describe("Circle name", () => {
  it("trims, joins spaces, drops control characters and caps the length", () => {
    expect(cleanCircleName("  Platform \n  team\u0007 ")).toBe("Platform team");
    expect(cleanCircleName("x".repeat(200))).toHaveLength(CIRCLE_NAME_MAX);
    expect(cleanCircleName(undefined)).toBe("");
    expect(cleanCircleName({})).toBe("");
  });

  it("keeps markup as plain characters, for React to show as text", () => {
    expect(cleanCircleName("<img src=x onerror=alert(1)>")).toBe("<img src=x onerror=alert(1)>");
  });
});

describe("invite link", () => {
  it("round-trips the name and the view through the hash query", () => {
    const link = inviteLink("https://example.org/hub/index.html#/old?circle=x", { name: "Platform & Data", visibility: "person" });
    expect(link).toBe("https://example.org/hub/index.html#/?circle=Platform+%26+Data&view=person");
    expect(readInvite(link.split("#/")[1])).toEqual({ name: "Platform & Data", visibility: "person" });
  });

  it("ignores links without a name or with an unknown view", () => {
    expect(readInvite("")).toBeNull();
    expect(readInvite("?circle=Platform")).toBeNull();
    expect(readInvite("?circle=Platform&view=all")).toBeNull();
    expect(readInvite("?circle=%20%20&view=team")).toBeNull();
    expect(readInvite("circle=Platform&view=team")).toEqual({ name: "Platform", visibility: "team" });
  });
});

describe("who sees your answers", () => {
  it("says only you when no Circle is set up", () => {
    expect(audienceText("", "person")).toMatch(/^Only you/);
  });

  it("names the Circle and what the lead sees", () => {
    expect(audienceText("Platform", "team")).toContain("You're sharing with Platform. Your lead chose team level");
    expect(audienceText("Platform", "team")).toContain("not your own answers");
    // Honest about the file: it still holds the answers (ADR-0010).
    expect(audienceText("Platform", "team")).toContain("The profile file you send still holds your answers");
    expect(audienceText("Platform", "person")).toContain("they'll see your name and your answers");
  });
});

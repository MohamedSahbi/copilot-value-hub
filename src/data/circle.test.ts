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
  it("round-trips the name, the view and the smallest group through the hash query", () => {
    const link = inviteLink("https://example.org/hub/index.html#/old?circle=x", { name: "Platform & Data", team: "", visibility: "person", minTeam: 3, off: [] });
    expect(link).toBe("https://example.org/hub/index.html#/?circle=Platform+%26+Data&view=person&min=3&cost=0");
    expect(readInvite(link.split("#/")[1])).toEqual({ name: "Platform & Data", team: "", visibility: "person", minTeam: 3, off: [], costs: false });
  });

  it("carries the sections the lead switched off, and only safe keys (ADR-0015)", () => {
    const link = inviteLink("https://example.org/", { name: "P", team: "Pay ments", visibility: "team", minTeam: 1, off: ["models", "metrics"] });
    expect(link).toContain("&off=models%2Cmetrics");
    expect(readInvite(link.split("#/")[1])?.off).toEqual(["models", "metrics"]);
    expect(readInvite(link.split("#/")[1])?.team).toBe("Pay ments");
    expect(readInvite("?circle=P&view=team&off=models,<x>,models,")?.off).toEqual(["models"]);
  });
  it("tells members when their lead can see cost (ADR-0040)", () => {
    const link = inviteLink("https://example.org/", { name: "P", team: "", visibility: "team", minTeam: 5, off: [], costs: true });
    expect(link).toContain("cost=1");
    expect(readInvite(link.split("#/")[1])?.costs).toBe(true);
    expect(readInvite("?circle=P&view=team")?.costs).toBeUndefined();
    const off = inviteLink("https://example.org/", { name: "P", team: "", visibility: "team", minTeam: 5, off: [], costs: false });
    expect(off).toContain("cost=0");
    expect(readInvite(off.split("#/")[1])?.costs).toBe(false);
    expect(audienceText("P", "team", 5, true)).toContain("Your lead can see cost for this team");
    expect(audienceText("P", "person", 5, true)).toContain("never per person");
    expect(audienceText("P", "team", 5)).not.toContain("cost");
  });

  it("reads a link without min, or with an unknown one, as 5 (ADR-0044)", () => {
    expect(readInvite("?circle=Platform&view=team")?.minTeam).toBe(5);
    expect(readInvite("?circle=Platform&view=team&min=4")?.minTeam).toBe(5);
    expect(readInvite("?circle=Platform&view=team&min=abc")?.minTeam).toBe(5);
  });
  it("keeps a lower value the link carries", () => {
    expect(readInvite("?circle=Platform&view=team&min=1")?.minTeam).toBe(1);
    expect(readInvite("?circle=Platform&view=team&min=3")?.minTeam).toBe(3);
  });

  it("ignores links without a name or with an unknown view", () => {
    expect(readInvite("")).toBeNull();
    expect(readInvite("?circle=Platform")).toBeNull();
    expect(readInvite("?circle=Platform&view=all")).toBeNull();
    expect(readInvite("?circle=%20%20&view=team")).toBeNull();
    expect(readInvite("circle=Platform&view=team")).toEqual({ name: "Platform", team: "", visibility: "team", minTeam: 5, off: [], costs: undefined });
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

  it("tells a member plainly what a team of one means at team level (ADR-0032)", () => {
    expect(audienceText("Platform", "team", 1)).toContain("If you're the only one in your team, the team average is your own answers.");
    expect(audienceText("Platform", "team", 3)).toContain("Teams with fewer than 3 people are not shown on their own: they are combined with other small teams.");
    expect(audienceText("Platform", "team")).toContain("Teams with fewer than 5 people");
    expect(audienceText("Platform", "person", 1)).not.toContain("only one in your team");
  });
});

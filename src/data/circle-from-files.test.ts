import { describe, expect, it } from "vitest";
import { DEFAULT_SETTINGS } from "@/data/assessment";
import { circleFromProfiles, circleQuestion, offerCircle, withCircle } from "@/data/circle-from-files";

const shared = (name: string, minTeam: 1 | 2 | 3 | 5 = 5, visibility: "team" | "person" = "team") => ({ sharedWith: { name, visibility, minTeam } });

describe("a Circle from loaded profile files", () => {
  it("takes the Circle most profiles were shared with", () => {
    expect(circleFromProfiles([shared("Payments"), {}, shared("Ops", 3), shared("Payments")])?.name).toBe("Payments");
    expect(circleFromProfiles([{}, {}])).toBeUndefined();
  });
  it("ties go to the first Circle loaded", () => {
    expect(circleFromProfiles([shared("Ops"), shared("Payments")])?.name).toBe("Ops");
  });
  it("keeps the most private choice among files with that name: team level and the largest number", () => {
    const c = circleFromProfiles([shared("Payments", 1, "person"), shared("Payments", 2, "person"), shared("payments", 5, "team")]);
    expect(c).toEqual({ name: "Payments", visibility: "team", minTeam: 5 });
  });
  it("cleans the name from the file", () => {
    expect(circleFromProfiles([shared("  Pay\u0007ments   Team ")])?.name).toBe("Payments Team");
  });
  it("is offered only when the page has no Circle", () => {
    expect(offerCircle({ circleName: "   " }, [shared("Payments")])?.name).toBe("Payments");
    expect(offerCircle(DEFAULT_SETTINGS, [shared("Payments")])?.name).toBe("Payments");
    expect(offerCircle({ circleName: "Mine" }, [shared("Payments")])).toBeUndefined();
  });
  it("sets the name, the view and the team size for one team and several", () => {
    const s = withCircle(DEFAULT_SETTINGS, { name: " Payments ", visibility: "person", minTeam: 3 });
    expect(s).toMatchObject({ circleName: "Payments", visibility: "person", minTeam: 3, minDepartment: 3 });
  });
  it("asks in plain words", () => {
    expect(circleQuestion({ name: "Payments", visibility: "team", minTeam: 5 }).description).toContain("team level, teams with fewer than 5 people hidden");
    expect(circleQuestion({ name: "Payments", visibility: "team", minTeam: 1 }).description).toContain("every team shown");
    expect(circleQuestion({ name: "Payments", visibility: "person", minTeam: 3 }).description).toContain("each person, teams with fewer than 3 people hidden");
  });
});

describe("profiles already on the page count", () => {
  it("a later file shared at each person can't loosen what an earlier one at team level chose", () => {
    const onPage = [shared("Payments", 5, "team")];
    const loaded = [shared("Payments", 2, "person")];
    expect(offerCircle(DEFAULT_SETTINGS, [...onPage, ...loaded])).toEqual({ name: "Payments", visibility: "team", minTeam: 5 });
  });
});

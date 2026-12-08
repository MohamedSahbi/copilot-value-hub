import { describe, expect, it } from "vitest";
import { DEFAULT_SETTINGS } from "@/data/assessment";
import { circleFromProfiles, circleQuestion, offerCircle, withCircle } from "@/data/circle-from-files";

const shared = (name: string, minTeam: 1 | 2 | 3 | 5 = 5, visibility: "team" | "person" = "team") => ({ sharedWith: { name, visibility, minTeam } });

describe("a Circle from loaded profile files", () => {
  it("takes the Circle most profiles were shared with", () => {
    expect(circleFromProfiles([shared("Payments"), {}, shared("Ops", 3), shared("Payments")])?.name).toBe("Payments");
    expect(circleFromProfiles([{}, {}])).toBeUndefined();
  });
  it("is offered only when the page has no Circle", () => {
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
  });
});

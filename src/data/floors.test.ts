import { describe, expect, it } from "vitest";
import { DEFAULT_SETTINGS, normalizeSettings } from "@/data/assessment";
import { groupFloor, isDepartmentView, lowConfidence } from "@/data/floors";

const team = (t: string) => ({ team: t });

describe("group floors (ADR-0032)", () => {
  it("shows every team, even a team of one, by default for the lead's own team", () => {
    expect(groupFloor(DEFAULT_SETTINGS, [team("A")])).toBe(1);
  });
  it("uses 3 by default when the view spans several teams", () => {
    expect(isDepartmentView([team("A"), team("B")])).toBe(true);
    expect(groupFloor(DEFAULT_SETTINGS, [team("A"), team("B")])).toBe(3);
  });
  it("follows the Circle's own choice", () => {
    const s = { ...DEFAULT_SETTINGS, minTeam: 3 as const, minDepartment: 1 as const };
    expect(groupFloor(s, [team("A")])).toBe(3);
    expect(groupFloor(s, [team("A"), team("B")])).toBe(1);
  });
  it("flags groups under 5 as low confidence", () => {
    expect(lowConfidence(4)).toBe(true);
    expect(lowConfidence(5)).toBe(false);
  });
  it("reads only known floor values from settings", () => {
    expect(normalizeSettings({ minTeam: 2, minDepartment: 5 })).toMatchObject({ minTeam: 2, minDepartment: 5 });
    expect(normalizeSettings({ minTeam: 4, minDepartment: "3" })).toMatchObject({ minTeam: 1, minDepartment: 3 });
  });
});

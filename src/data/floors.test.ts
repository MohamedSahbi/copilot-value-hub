import { describe, expect, it } from "vitest";
import { DEFAULT_SETTINGS, normalizeSettings } from "@/data/assessment";
import { boardFloor, groupFloor, isDepartmentView, lowConfidence, voiceAuthor, voiceVisible } from "@/data/floors";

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

describe("board floor", () => {
  const two = [team("A"), team("A"), team("B")];
  it("decides 'several teams' from every loaded profile, not the filters", () => {
    expect(boardFloor(DEFAULT_SETTINGS, two, false)).toBe(3);
    expect(boardFloor(DEFAULT_SETTINGS, [team("A")], false)).toBe(1);
  });
  it("needs 2 people when a role filter narrows a team at team level", () => {
    expect(boardFloor({ ...DEFAULT_SETTINGS, visibility: "team" }, [team("A")], true)).toBe(2);
    expect(boardFloor({ ...DEFAULT_SETTINGS, visibility: "person" }, [team("A")], true)).toBe(1);
    expect(boardFloor({ ...DEFAULT_SETTINGS, visibility: "team" }, two, true)).toBe(3);
  });
});

describe("voice author", () => {
  const all = [
    { role: "Developer", team: "A" }, { role: "Developer", team: "A" }, { role: "Tester", team: "A" },
  ];
  it("leaves out a role only one person in the team has, at team level", () => {
    expect(voiceAuthor(all[2], all, 1, true)).toBe("A");
    expect(voiceAuthor(all[0], all, 1, true)).toBe("Developer, A");
    expect(voiceAuthor(all[0], all, 3, true)).toBe("A");
  });
  it("keeps the role when the lead sees each person anyway", () => {
    expect(voiceAuthor(all[2], all, 1, false)).toBe("Tester, A");
  });
});

describe("voice visible", () => {
  const testers = [{ team: "A" }, { team: "B" }, { team: "C" }];
  it("hides comments from teams under the floor", () => {
    expect(voiceVisible({ team: "A" }, 2, testers, 3, false, false)).toBe(false);
    expect(voiceVisible({ team: "A" }, 3, testers, 3, false, false)).toBe(true);
  });
  it("at team level with a role filter, needs max(2, floor) people of that role in the team", () => {
    // Three testers in three teams: each comment would be from the only tester in its team.
    expect(voiceVisible({ team: "A" }, 5, testers, 3, true, true)).toBe(false);
    expect(voiceVisible({ team: "A" }, 5, [{ team: "A" }, { team: "A" }], 1, true, true)).toBe(true);
    expect(voiceVisible({ team: "A" }, 5, testers, 1, false, true)).toBe(true);
  });
});

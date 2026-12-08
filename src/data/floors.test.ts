import { describe, expect, it } from "vitest";
import { DEFAULT_SETTINGS, normalizeSettings } from "@/data/assessment";
import { agreedAbove, settingLabel, smallTeamsHow, teamAverageMin, boardFloor, combineSmallTeams, combinedNote, groupFloor, isDepartmentView, lowConfidence, voiceAuthor, voiceVisible } from "@/data/floors";
import type { CircleSnapshot } from "@/data/assessment";

const team = (t: string) => ({ team: t });

describe("hide teams with fewer than N people (ADR-0044)", () => {
  it("labels the setting \"Show every team\" for 1 (PR #42 review)", () => {
    expect(settingLabel(1)).toBe("Show every team");
    expect(settingLabel(5)).toBe("Hide teams with fewer than 5 people");
  });
  it("starts at 5 for one team", () => {
    expect(groupFloor(DEFAULT_SETTINGS, [team("A")])).toBe(5);
  });
  it("starts at 5 for several teams too", () => {
    expect(isDepartmentView([team("A"), team("B")])).toBe(true);
    expect(groupFloor(DEFAULT_SETTINGS, [team("A"), team("B")])).toBe(5);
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
    expect(normalizeSettings({ minTeam: 4, minDepartment: "3" })).toMatchObject({ minTeam: 5, minDepartment: 5 });
    expect(normalizeSettings({})).toMatchObject({ minTeam: 5, minDepartment: 5 });
  });
});

describe("board floor", () => {
  const two = [team("A"), team("A"), team("B")];
  it("decides 'several teams' from every loaded profile, not the filters", () => {
    const old = { ...DEFAULT_SETTINGS, minTeam: 1 as const, minDepartment: 3 as const };
    expect(boardFloor(old, two, false)).toBe(3);
    expect(boardFloor(old, [team("A")], false)).toBe(1);
  });
  it("needs 2 people when a role filter narrows a team at team level", () => {
    const one = { ...DEFAULT_SETTINGS, minTeam: 1 as const, minDepartment: 3 as const };
    expect(boardFloor({ ...one, visibility: "team" }, [team("A")], true)).toBe(2);
    expect(boardFloor({ ...one, visibility: "person" }, [team("A")], true)).toBe(1);
    expect(boardFloor({ ...one, visibility: "team" }, two, true)).toBe(3);
    expect(boardFloor({ ...DEFAULT_SETTINGS, visibility: "team" }, two, true)).toBe(5);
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

const people = (sizes: Record<string, number>) => Object.entries(sizes).flatMap(([t, n]) => Array.from({ length: n }, () => team(t)));

describe("small teams combined (ADR-0044)", () => {
  it("combines teams under N into one row and keeps the rest on their own", () => {
    const c = combineSmallTeams(people({ A: 12, B: 9, C: 3, D: 2 }), 5);
    expect(c.units.map((u) => u.label)).toEqual(["A", "B", "Small teams combined (2 teams, 5 people)"]);
    expect(c.units.at(-1)).toMatchObject({ combined: true, teams: ["C", "D"], n: 5 });
    expect(c.small).toBe(2);
    expect(c.joined).toBe(0);
    expect(c.unitOf.get("D")?.combined).toBe(true);
  });
  it("totals count everyone: the rows add up to every loaded person", () => {
    const all = people({ A: 12, B: 9, C: 3, D: 2 });
    expect(combineSmallTeams(all, 5).units.reduce((s, u) => s + u.n, 0)).toBe(all.length);
  });
  it("adds the next smallest team when the small teams together are still under N (AT-03)", () => {
    const c = combineSmallTeams(people({ A: 12, B: 9, C: 3 }), 5);
    expect(c.units.map((u) => u.label)).toEqual(["A", "Small teams combined (2 teams, 12 people)"]);
    expect(c.units[1].teams).toEqual(["B", "C"]);
    expect(c.joined).toBe(1);
  });
  it("keeps adding teams until the combined row reaches N", () => {
    const c = combineSmallTeams(people({ A: 5, B: 5, C: 1 }), 12);
    expect(c.units).toEqual([]);
    const d = combineSmallTeams(people({ A: 5, B: 6, C: 1, D: 7 }), 6);
    expect(d.units.map((u) => u.label)).toEqual(["D", "B", "Small teams combined (2 teams, 6 people)"]);
  });
  it("shows nothing when the whole Circle together is under N", () => {
    const c = combineSmallTeams(people({ A: 2, B: 2 }), 5);
    expect(c.units).toEqual([]);
    expect(c.unitOf.size).toBe(0);
  });
  it("leaves every team on its own when none is under N", () => {
    const c = combineSmallTeams(people({ A: 1, B: 2 }), 1);
    expect(c.units.every((u) => !u.combined)).toBe(true);
    expect(c.small).toBe(0);
  });
  it("says it in one line", () => {
    expect(combinedNote({ small: 2, joined: 0 }, 5)).toBe("2 teams under 5 people are combined. Change in Settings.");
    expect(combinedNote({ small: 1, joined: 1 }, 5)).toBe("1 team under 5 people is combined with the next smallest team. Change in Settings.");
    expect(combinedNote({ small: 0, joined: 0 }, 5)).toBe("");
  });
});

describe("what people agreed to", () => {
  const shared = (minTeam: 1 | 2 | 3 | 5, visibility: "team" | "person" = "team") => ({ team: "A", sharedWith: { name: "Platform", visibility, minTeam } satisfies CircleSnapshot });
  it("keeps the highest value people agreed to while their answers are loaded", () => {
    const s = { ...DEFAULT_SETTINGS, minTeam: 3 as const };
    expect(groupFloor(s, [shared(5), shared(3)])).toBe(5);
    expect(agreedAbove([shared(5), shared(3), {}], 3)).toBe(1);
  });
  it("ignores files shared when the lead could see each person", () => {
    const s = { ...DEFAULT_SETTINGS, minTeam: 2 as const };
    expect(groupFloor(s, [shared(5, "person")])).toBe(2);
  });
});

describe("how it works, in Settings", () => {
  it("explains the setting with the Circle's own number and the app's words only", () => {
    const text = smallTeamsHow(3).join(" ");
    expect(text).toContain('"Small teams combined (2 teams, 3 people)"');
    expect(text).toContain("Totals count everyone");
    expect(text).not.toMatch(/floor|group/i);
  });
});

describe("how it works with N = 1", () => {
  it("says every team is shown, with no combined row", () => {
    const text = smallTeamsHow(1).join(" ");
    expect(text).toContain("Every team gets its own row");
    expect(text).not.toContain("Small teams combined");
    expect(text).not.toMatch(/1 people/);
  });
});

describe("team average on your own profile", () => {
  it("needs 2 people, and follows the higher number people agreed to", () => {
    const one = { ...DEFAULT_SETTINGS, minTeam: 1 as const, minDepartment: 1 as const };
    expect(teamAverageMin(one, [team("A")])).toBe(2);
    const low = { ...DEFAULT_SETTINGS, minTeam: 2 as const, minDepartment: 2 as const };
    const shared = { team: "A", sharedWith: { name: "Platform", visibility: "team" as const, minTeam: 5 as const } };
    expect(teamAverageMin(low, [shared, team("A")])).toBe(5);
  });
});

import { describe, expect, it } from "vitest";
import { DEFAULT_SETTINGS, SAMPLE_RESPONSES, normalizeSettings, type Response } from "@/data/assessment";
import { MEMBERS_MAX, addMember, hasRoom, cleanHandle, cleanMembers, countedRecords, leadInList, membersForPack, membersText, rejectedMembers, roster, type Member } from "@/data/roster";
import { emailKey } from "@/data/matching";
import { teamPack } from "@/data/files";

const person = (id: string, handle?: string, email?: string): Response => ({ ...SAMPLE_RESPONSES[0], id, handle, email });
const h = (...handles: string[]): Member[] => handles.map((handle) => ({ handle }));
const settings = (over: Partial<typeof DEFAULT_SETTINGS>) => ({ ...DEFAULT_SETTINGS, ...over });

describe("cleaning handles (ADR-0033)", () => {
  it("trims, drops @ and lowercases", () => {
    expect(cleanHandle("  @Octo-Cat ")).toBe("octo-cat");
    expect(cleanHandle("ana_acme")).toBe("ana_acme");
  });
  it("refuses what can't be a handle", () => {
    expect(cleanHandle("<b>x</b>")).toBe("");
    expect(cleanHandle("-ana")).toBe("");
    expect(cleanHandle(42)).toBe("");
  });
  it("reads a list from lines, commas or spaces, without duplicates", () => {
    expect(cleanMembers("ana\n@Bo, cy;ana  dee")).toEqual(h("ana", "bo", "cy", "dee"));
    expect(cleanMembers(["Ana", "<x>", 3])).toEqual(h("ana"));
  });
  it("keeps at most 50", () => {
    const many = Array.from({ length: 70 }, (_, i) => `dev${i}`).join("\n");
    expect(cleanMembers(many)).toHaveLength(MEMBERS_MAX);
    expect(addMember(cleanMembers(many), { handle: "one-more" })).toHaveLength(MEMBERS_MAX);
    expect(cleanMembers(many, Infinity)).toHaveLength(70);
  });
  it("names the parts that are not handles", () => {
    expect(rejectedMembers("ana, <script>, bo")).toEqual(["<script>"]);
  });
  it("settings read the lead, list and count choice, with safe defaults", () => {
    const s = normalizeSettings({ lead: "@Lea", members: "ana bo", countLead: false });
    expect(s).toMatchObject({ lead: "lea", members: h("ana", "bo"), countLead: false });
    expect(normalizeSettings({})).toMatchObject({ lead: "", members: [], countLead: true });
  });
});

describe("who shared (ADR-0033)", () => {
  const records = [person("1", "Ana"), person("2", "lea"), person("3", "zed"), person("4")];
  it("is inactive without a list", () => {
    const r = roster(records, settings({ lead: "lea" }));
    expect(r.active).toBe(false);
    expect(r.outside).toEqual([]);
    expect([...r.leadIds]).toEqual(["2"]);
  });
  it("counts shared and waiting reports and flags files from outside", () => {
    const r = roster(records, settings({ lead: "lea", members: h("ana", "bo") }));
    expect(r.shared).toEqual(["ana"]);
    expect(r.waiting).toEqual(["bo"]);
    expect(r.outside.map((x) => x.id)).toEqual(["3"]);
    expect(r.noId.map((x) => x.id)).toEqual(["4"]);
  });
  it("compares handles with the handle ending removed", () => {
    const r = roster([person("1", "ana_acme")], settings({ members: h("ana"), handleSuffix: "_acme" }));
    expect(r.shared).toEqual(["ana"]);
  });
  it("leaves the lead's own answers out only when asked", () => {
    expect(countedRecords(records, settings({ lead: "lea" }))).toHaveLength(4);
    expect(countedRecords(records, settings({ lead: "lea", countLead: false })).map((x) => x.id)).toEqual(["1", "3", "4"]);
    expect(countedRecords(records, settings({ countLead: false }))).toHaveLength(4);
  });
});

describe("the lead on their own list (PR #20 review)", () => {
  it("is not counted as a report, and the list says so", () => {
    const s = settings({ lead: "lee", members: h("lee", "ana") });
    const r = roster([person("1", "lee"), person("2", "ana")], s);
    expect(r.shared).toEqual(["ana"]);
    expect(r.waiting).toEqual([]);
    expect(r.leadIds.has("1")).toBe(true);
    expect(leadInList(s)).toBe(true);
    expect(leadInList(settings({ lead: "lee", members: h("ana") }))).toBe(false);
  });
});

describe("room on the list for Add to Circle (PR #21 review)", () => {
  it("counts the lead's handle when it is on the list, so the button never shows without room", () => {
    const many = h(...Array.from({ length: MEMBERS_MAX - 1 }, (_, i) => `dev-${i}`));
    expect(hasRoom(many)).toBe(true);
    const full = [...many, { handle: "lee" }];
    expect(hasRoom(full)).toBe(false);
    expect(addMember(full, { handle: "one-more" })).toEqual(full);
  });
});

describe("a work email next to the handle (ADR-0045)", () => {
  it("reads one person per line: a handle, an email, or a handle then its email", () => {
    expect(cleanMembers("ana-dev Ana@Example.com\nbo@example.com\ncy, dee")).toEqual([
      { handle: "ana-dev", email: "ana@example.com" }, { email: "bo@example.com" }, { handle: "cy" }, { handle: "dee" },
    ]);
  });
  it("keeps a person named twice once, with the ID the second line adds", () => {
    expect(cleanMembers("ana\nana ana@example.com")).toEqual([{ handle: "ana", email: "ana@example.com" }]);
    expect(cleanMembers([{ email: "ANA@example.com" }, { handle: "ana", email: "ana@example.com" }])).toEqual([{ email: "ana@example.com", handle: "ana" }]);
  });
  it("reads lists saved before emails (plain handles) and drops what is neither", () => {
    expect(normalizeSettings({ members: ["ana", { handle: "bo", email: "bo@example.com" }, { email: "not an email" }] }).members)
      .toEqual([{ handle: "ana" }, { handle: "bo", email: "bo@example.com" }]);
    expect(rejectedMembers("ana a@b.co <x>")).toEqual(["<x>"]);
  });
  it("writes the list back as the lead typed it", () => {
    expect(membersText([{ handle: "ana", email: "ana@example.com" }, { email: "bo@example.com" }, { handle: "cy" }])).toBe("ana ana@example.com\nbo@example.com\ncy");
  });
  it("counts a report as shared when a profile matches the handle or the email", () => {
    const members = [{ handle: "ana", email: "ana@example.com" }, { email: "bo@example.com" }, { handle: "cy" }];
    const r = roster([person("1", undefined, "ana@example.com"), person("2", "bo-dev", "BO@example.com"), person("3", undefined, "zed@example.com"), person("4")], settings({ members }));
    expect(r.shared).toEqual(["ana", "bo@example.com"]);
    expect(r.waiting).toEqual(["cy"]);
    expect(r.outside.map((x) => x.id)).toEqual(["3"]);
    expect(r.noId.map((x) => x.id)).toEqual(["4"]);
  });
  it("Add to Circle carries the profile's email", () => {
    expect(addMember(h("ana"), { handle: "bo", email: "bo@example.com" })).toEqual([{ handle: "ana" }, { handle: "bo", email: "bo@example.com" }]);
    expect(addMember(h("ana"), { email: "cy@example.com" })).toEqual([{ handle: "ana" }, { email: "cy@example.com" }]);
  });
});

describe("PR #49 review", () => {
  it("counts a report once when two list entries are the same person after the handle ending is removed", () => {
    const r = roster([person("1", "ana_acme")], settings({ members: h("ana", "ana_acme", "bo"), handleSuffix: "_acme" }));
    expect(r.shared).toEqual(["ana"]);
    expect(r.waiting).toEqual(["bo"]);
  });
  it("keeps the email of the entry it drops as a duplicate (round 2)", () => {
    const r = roster([person("1", undefined, "ana@example.com")], settings({ members: [{ handle: "ana" }, { handle: "ana_acme", email: "ana@example.com" }], handleSuffix: "_acme" }));
    expect(r.shared).toEqual(["ana"]);
    expect(r.waiting).toEqual([]);
    expect(r.outside).toEqual([]);
  });
  it("accepts only emails the browser's own email field accepts too", () => {
    for (const bad of ["a@x..io", "a@-x.io", "a@x-.io", "ä@x.io", "a@x"]) expect(emailKey(bad)).toBe("");
    expect(emailKey("first.last+ai@mail.example-co.io")).toBe("first.last+ai@mail.example-co.io");
  });
  it("a team pack keeps handle-only reports as plain strings, so older releases still read them", () => {
    const members = [{ handle: "ana" }, { handle: "bo", email: "bo@example.com" }, { email: "cy@example.com" }];
    expect(membersForPack(members)).toEqual(["ana", { handle: "bo", email: "bo@example.com" }, { email: "cy@example.com" }]);
    const pack = teamPack([], [], settings({ members }));
    expect(normalizeSettings(JSON.parse(JSON.stringify(pack.settings))).members).toEqual(members);
  });
});

describe("PR #49 review round 3", () => {
  it("a line that joins two entries makes them one person", () => {
    expect(cleanMembers("ana\nana@example.com\nana ana@example.com")).toEqual([{ handle: "ana", email: "ana@example.com" }]);
    const r = roster([person("1", "ana", "ana@example.com")], settings({ members: cleanMembers("ana\nana@example.com\nana ana@example.com") }));
    expect(r.shared).toEqual(["ana"]);
  });
  it("never gives a handle to a second entry when another already has it (PR #50 review)", () => {
    expect(cleanMembers("ana@example.com\nana x@example.com\nana ana@example.com")).toEqual([{ email: "ana@example.com" }, { handle: "ana", email: "x@example.com" }]);
  });
});


describe("one profile is one report (plan Backlog, step B2)", () => {
  it("a handle on one line and the same person's email on another count once when a profile carries both", () => {
    const members = cleanMembers("ana\nana@example.com\nbo");
    expect(members).toHaveLength(3);
    const r = roster([person("1", "ana", "ana@example.com")], settings({ members }));
    expect(r.shared).toEqual(["ana"]);
    expect(r.waiting).toEqual(["bo"]);
  });
  it("keeps them apart while no profile joins them", () => {
    const r = roster([], settings({ members: cleanMembers("ana\nana@example.com") }));
    expect(r.waiting).toEqual(["ana", "ana@example.com"]);
  });
});

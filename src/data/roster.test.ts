import { describe, expect, it } from "vitest";
import { DEFAULT_SETTINGS, SAMPLE_RESPONSES, normalizeSettings, type Response } from "@/data/assessment";
import { MEMBERS_MAX, addMember, hasRoom, cleanHandle, cleanMembers, countedRecords, leadInList, rejectedMembers, roster } from "@/data/roster";

const person = (id: string, handle?: string): Response => ({ ...SAMPLE_RESPONSES[0], id, handle });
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
    expect(cleanMembers("ana\n@Bo, cy;ana  dee")).toEqual(["ana", "bo", "cy", "dee"]);
    expect(cleanMembers(["Ana", "x y", 3])).toEqual(["ana"]);
  });
  it("keeps at most 50", () => {
    const many = Array.from({ length: 70 }, (_, i) => `dev${i}`).join("\n");
    expect(cleanMembers(many)).toHaveLength(MEMBERS_MAX);
    expect(addMember(cleanMembers(many), "one-more")).toHaveLength(MEMBERS_MAX);
  });
  it("names the parts that are not handles", () => {
    expect(rejectedMembers("ana, <script>, bo")).toEqual(["<script>"]);
  });
  it("settings read the lead, list and count choice, with safe defaults", () => {
    const s = normalizeSettings({ lead: "@Lea", members: "ana bo", countLead: false });
    expect(s).toMatchObject({ lead: "lea", members: ["ana", "bo"], countLead: false });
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
    const r = roster(records, settings({ lead: "lea", members: ["ana", "bo"] }));
    expect(r.shared).toEqual(["ana"]);
    expect(r.waiting).toEqual(["bo"]);
    expect(r.outside.map((x) => x.id)).toEqual(["3"]);
    expect(r.noHandle.map((x) => x.id)).toEqual(["4"]);
  });
  it("compares handles with the handle ending removed", () => {
    const r = roster([person("1", "ana_acme")], settings({ members: ["ana"], handleSuffix: "_acme" }));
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
    const s = settings({ lead: "lee", members: ["lee", "ana"] });
    const r = roster([person("1", "lee"), person("2", "ana")], s);
    expect(r.shared).toEqual(["ana"]);
    expect(r.waiting).toEqual([]);
    expect(r.leadIds.has("1")).toBe(true);
    expect(leadInList(s)).toBe(true);
    expect(leadInList(settings({ lead: "lee", members: ["ana"] }))).toBe(false);
  });
});

describe("room on the list for Add to Circle (PR #21 review)", () => {
  it("counts the lead's handle when it is on the list, so the button never shows without room", () => {
    const many = Array.from({ length: MEMBERS_MAX - 1 }, (_, i) => `dev-${i}`);
    expect(hasRoom(many)).toBe(true);
    const full = [...many, "lee"];
    expect(hasRoom(full)).toBe(false);
    expect(addMember(full, "one-more")).toEqual(full);
  });
});

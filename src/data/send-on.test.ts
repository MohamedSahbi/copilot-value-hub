import { describe, expect, it } from "vitest";
import { DEFAULT_SETTINGS, SAMPLE_RESPONSES, type Response } from "@/data/assessment";
import type { ToolActivityDay } from "@/data/canonical";
import { personCode } from "@/data/circle-code";
import { parseHubJson } from "@/data/files";
import type { Scope } from "@/data/scope";
import { choicesOnly, csvRowsToSendOn, packToSendOn } from "@/data/send-on";
import type { UserMetric } from "@/data/usage";

const secret = "e".repeat(64);
const people: Response[] = [
  { ...SAMPLE_RESPONSES[0], sharedResult: { date: "2026-12-01", quadrant: "agentic", stage: "Collaborator" }, handle: "kite_acme", email: "kite@example.com", notes: [{ about: "usage", text: "I was on leave" }], fluency: [{ fileName: "kite-laptop.json", machine: "Kite's laptop", importedAt: "2026-11-01T00:00:00Z" }] },
  { ...SAMPLE_RESPONSES[1], handle: undefined, email: "wren@example.com" },
  { ...SAMPLE_RESPONSES[2], handle: undefined, email: undefined },
];
const metric = (login: string): UserMetric => ({ login, days: 1, activeDays: 1, interactions: 0, generations: 0, acceptances: 0, usedAgent: false, usedChat: true, lastDay: "2026-11-28" });
const day = (person_key: string): ToolActivityDay => ({ person_key, tool: "github-copilot", date: "2026-11-28", surfaces: ["chat"], credits_used: 1, vendor_phase: null });
const scopes: Scope[] = [
  { id: "team:customer portal", kind: "team", name: "Customer Portal", members: ["kite"], repos: [] },
  { id: "project:atlas", kind: "project", name: "Atlas", members: ["kite@example.com", "rook@example.com"], repos: ["acme-sample/app"] },
];
const settings = { ...DEFAULT_SETTINGS, visibility: "person" as const, handleSuffix: "_acme", lead: "kite", members: [{ handle: "kite", email: "kite@example.com" }] };
const input = {
  records: people, metrics: [metric("kite_acme"), metric("stray")], settings, handleLinks: [{ login: "stray", handle: "kite_acme" }],
  costs: { currency: "EUR", teams: { "Customer Portal": { paidSeats: 4 } }, share: 0.5 },
  extra: { activity: [day("kite_acme"), day("wren@example.com")], scopes, secret, stories: [{ id: "s1", team: "Customer Portal", title: "Faster releases", problem: "p", evidence: "e", date: "2026-11-01" }] },
};

describe("a team pack sent on (ADR-0045, AT-11)", () => {
  it("holds no login, email, name, typed text, roster, secret or costs while the cost view is off", async () => {
    const pack = await packToSendOn(input as never, secret);
    const text = JSON.stringify(pack);
    for (const leak of ["kite", "wren", "rook", "example.com", SAMPLE_RESPONSES[0].name, SAMPLE_RESPONSES[1].name, "I was on leave", "laptop", secret, "Faster releases", "_acme"]) expect(text).not.toContain(leak);
    for (const r of SAMPLE_RESPONSES.slice(0, 2)) for (const t of [r.answers.win, r.answers.pain]) if (typeof t === "string" && t) expect(text).not.toContain(t);
    expect(pack).not.toHaveProperty("costs");
    expect(pack).not.toHaveProperty("secret");
    expect(pack).not.toHaveProperty("stories");
    // The result someone shared with their lead stays with that lead (B3c).
    expect(text).not.toContain("sharedResult");
    expect(pack.settings.visibility).toBe("team");
    for (const k of ["lead", "members", "handleSuffix", "costs"]) expect(pack.settings).not.toHaveProperty(k);
    expect(pack.leftOut).toBe(1);
    expect(pack.sentOn).toBe(true);
  });
  it("gives a person the same code in profiles, usage, activity and teams, and keeps their picked answers", async () => {
    const pack = await packToSendOn(input as never, secret);
    const kite = await personCode(secret, "kite_acme");
    const wren = await personCode(secret, "wren@example.com");
    // The third profile has no handle or email, so nothing to make a code from.
    expect(pack.profiles.map((p) => p.handle)).toEqual([kite, wren]);
    expect(pack.profiles[0].answers).toEqual(choicesOnly(SAMPLE_RESPONSES[0].answers));
    expect(pack.profiles[0].answers).not.toHaveProperty("win");
    // "stray" was paired by hand with kite, so its row carries kite's code too.
    expect(pack.metrics.map((m) => m.login)).toEqual([kite, kite]);
    expect(pack.activity?.map((d) => d.person_key)).toEqual([kite, wren]);
    expect(pack.scopes?.find((s) => s.kind === "team")?.members).toEqual([await personCode(secret, "kite_acme")]);
    expect(pack.scopes?.find((s) => s.kind === "project")).toMatchObject({ members: [], repos: ["acme-sample/app"] });
  });
  it("keeps costs while \"Costs per team\" is on, and loads back as a team pack", async () => {
    const pack = await packToSendOn({ ...input, settings: { ...settings, costs: true } } as never, secret);
    expect(pack.costs).toMatchObject({ currency: "EUR", share: 0.5 });
    const res = parseHubJson(JSON.parse(JSON.stringify(pack)), "t");
    expect(res.error).toBeUndefined();
    expect(res.profiles).toHaveLength(2);
    expect(res.secret).toBeUndefined();
  });
});

describe("loading a copy sent on (PR #65 review)", () => {
  it("keeps the receiver's own lead, list of reports, handle ending and cost switch", async () => {
    const { packSettings } = await import("@/data/files");
    const { leftOut: _n, ...file } = await packToSendOn(input as never, secret);
    void _n;
    const res = parseHubJson(JSON.parse(JSON.stringify(file)), "t");
    const mine = { ...DEFAULT_SETTINGS, lead: "dept-lead", members: [{ handle: "dept-lead" }], handleSuffix: "_corp", costs: true };
    const next = packSettings(res.settings!, mine, res.missingSettings);
    expect(next).toMatchObject({ lead: "dept-lead", members: [{ handle: "dept-lead" }], handleSuffix: "_corp", costs: true, visibility: "team" });
  });
});

describe("CSV export with codes", () => {
  it("has a code column and no id, name, handle or typed answers", async () => {
    const rows = await csvRowsToSendOn(people, secret);
    expect(rows).toHaveLength(2);
    expect(rows[0].code).toBe(await personCode(secret, "kite_acme"));
    for (const k of ["id", "name", "handle", "win", "pain"]) expect(rows[0]).not.toHaveProperty(k);
    expect(rows[0]).toHaveProperty("team", SAMPLE_RESPONSES[0].team);
  });
  it("reads back with the code as the handle and id, so loading it twice adds no one", async () => {
    const { toCsv, parseCsv } = await import("@/lib/csv");
    const rows = await csvRowsToSendOn(people, secret);
    const res = parseHubJson(parseCsv(toCsv(rows)), "csv");
    expect(res.profiles.map((p) => [p.id, p.handle])).toEqual(rows.map((r) => [r.code, r.code]));
  });
});

describe("delivery rows in team packs (B3b)", () => {
  const row = { team_key: "Platform", repo_key: "acme-sample/app", week_start: "2026-11-23", prs_merged: 12, pr_size_median: 80, pr_size_p90: 300, review_hours_median: 5, review_hours_p90: 20,
    lead_time_hours_median: null, deploys: null, change_failure_rate: null, rework_rate: null, incidents: null, vuln_fix_days_median: null, share_new_work: null, reviews_per_reviewer: null, prs_unreviewed: null };
  it("travel in the pack kept and the copy sent on, and load back with the delivery file's checks", async () => {
    const kept = JSON.parse(JSON.stringify((await import("@/data/files")).teamPack([], [], DEFAULT_SETTINGS, [], undefined, { delivery: [row] })));
    expect(parseHubJson(kept, "t").delivery).toEqual([row]);
    const sent = JSON.parse(JSON.stringify(await packToSendOn({ ...input, extra: { ...input.extra, delivery: [row] } } as never, secret)));
    expect(parseHubJson(sent, "t").delivery).toEqual([row]);
    kept.delivery[0].prs_merged = -4;
    expect(parseHubJson(kept, "t").delivery?.[0].prs_merged).toBeNull();
  });
});

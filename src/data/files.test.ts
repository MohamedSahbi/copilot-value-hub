import { describe, expect, it } from "vitest";
import { DEFAULT_SETTINGS, SAMPLE_RESPONSES } from "@/data/assessment";
import { must } from "@/test-utils";
import { extractFluency, loginOf, metricFor, packSettings, parseHandles, parseHubJson, parseNdjson, parseNdjsonStream, profileFile, summarizeMetrics, teamPack } from "@/data/files";

const ndjson = [
  JSON.stringify({ user_login: "Octo", day: "2026-11-02", user_initiated_interaction_count: 3, code_generation_activity_count: 5, code_acceptance_activity_count: 2, used_chat: true }),
  JSON.stringify({ user_login: "octo", day: "2026-11-03", user_initiated_interaction_count: 0, code_generation_activity_count: 0, code_acceptance_activity_count: 0 }),
  JSON.stringify({ user: { login: "cat" }, day: "2026-11-03", used_agent: true }),
  "not json",
  JSON.stringify({ day: "2026-11-03" }),
  "",
].join("\n");

describe("usage metrics NDJSON", () => {
  it("reads the login from the known field shapes", () => {
    expect(loginOf({ user_login: " a " })).toBe("a");
    expect(loginOf({ login: "b" })).toBe("b");
    expect(loginOf({ user: { login: "c" } })).toBe("c");
    expect(loginOf({ user: "d" })).toBe("d");
    expect(loginOf({})).toBe("");
  });
  it("skips bad lines and lines without a login, and says why", () => {
    const { lines, skipped } = parseNdjson(ndjson);
    expect(lines).toHaveLength(3);
    expect(skipped).toEqual({ "not JSON": 1, "without a login": 1 });
  });
  it("skips JSON that is not an object", () => {
    expect(parseNdjson("[1,2]\n5\nnull").skipped).toEqual({ "not a JSON object": 3 });
  });
  it("streams a file in chunks that split lines anywhere and gives the same result", async () => {
    const bytes = new TextEncoder().encode(ndjson);
    const stream = new ReadableStream<Uint8Array>({
      start(c) { for (let i = 0; i < bytes.length; i += 7) c.enqueue(bytes.slice(i, i + 7)); c.close(); },
    });
    const streamed = await parseNdjsonStream(stream);
    expect(streamed).toEqual(parseNdjson(ndjson));
  });
  it("sums per person, case-insensitive, and counts only active days as active", () => {
    const metrics = summarizeMetrics(parseNdjson(ndjson).lines);
    const octo = metricFor(metrics, "OCTO");
    expect(octo).toMatchObject({ days: 2, activeDays: 1, interactions: 3, generations: 5, acceptances: 2, usedChat: true, usedAgent: false, lastDay: "2026-11-03" });
    expect(octo?.firstDay).toBe("2026-11-02");
    // Agent mode in chat is chat (ADR-0047): an active day, but not agent work.
    expect(metricFor(metrics, "cat")).toMatchObject({ activeDays: 1, usedAgent: false });
    expect(metricFor(metrics, undefined)).toBeUndefined();
  });
  it("leaves out interactions, generations and acceptances when the export has no such field (PR #21 review)", () => {
    const lines = [{ user_login: "quiet", day: "2026-11-02", used_chat: true }, { user_login: "quiet", day: "2026-11-03", user_initiated_interaction_count: 4 }];
    const [q] = summarizeMetrics(parseNdjson(lines.map((l) => JSON.stringify(l)).join("\n")).lines);
    expect(q.interactions).toBe(4);
    expect(q).not.toHaveProperty("generations");
    expect(q).not.toHaveProperty("acceptances");
    expect(q.activeDays).toBe(2);
  });
  it("adds up credits and lines, counts agent days and keeps the highest distinct counts (metric definitions)", () => {
    const lines = [
      { user_login: "dev", day: "2026-11-02", ai_credits_used: 1.25, loc_added_sum: 40, loc_suggested_to_add_sum: 60, used_agent: true, distinct_mcp_use_count: 2, distinct_skill_use_count: 1, totals_by_feature: [{ feature: "agent_edit", code_generation_activity_count: 3 }] },
      { user_login: "dev", day: "2026-11-05", used_agent: true, totals_by_feature: [{ feature: "chat_panel_agent_mode", user_initiated_interaction_count: 4 }] },
      { user_login: "dev", day: "2026-11-03", ai_credits_used: 0.5, loc_added_sum: 10, used_agent: false, used_copilot_cloud_agent: true, used_cli: true, distinct_mcp_use_count: 1 },
      { user_login: "dev", day: "2026-11-04", used_agent: false, used_copilot_code_review_active: false },
    ].map((l) => JSON.stringify(l)).join("\n");
    expect(summarizeMetrics(parseNdjson(lines).lines)[0]).toMatchObject({
      days: 4, activeDays: 3, credits: 1.75, locAdded: 50, locSuggested: 60, agentDays: 2, usedAgent: true,
      usedCli: true, usedCloudAgent: true, usedCodeReview: false, mcpServers: 2, skills: 1,
    });
  });
  it("leaves out fields the export does not have, so missing is never read as 0", () => {
    const m = summarizeMetrics(parseNdjson(ndjson).lines);
    expect(metricFor(m, "octo")).not.toHaveProperty("credits");
    expect(metricFor(m, "octo")).not.toHaveProperty("agentDays");
    // `used_agent` alone says nothing about agent edits or the cloud agent.
    expect(metricFor(m, "cat")).not.toHaveProperty("agentDays");
  });
  it("tolerates fields GitHub adds later", () => {
    const line = JSON.stringify({ user_login: "x", day: "2026-11-04", some_new_field: { nested: [1, 2] } });
    expect(summarizeMetrics(parseNdjson(line).lines)[0].days).toBe(1);
  });
});

describe("parseHandles", () => {
  it("splits on spaces, commas and semicolons, strips @ and removes duplicates", () => {
    expect(parseHandles("@a, b;c\n a  d")).toEqual(["a", "b", "c", "d"]);
  });
});

describe("extractFluency (generic JSON)", () => {
  it("keeps numbers and stage labels and drops anything that may name repos, files or people", () => {
    const out = extractFluency({
      score: 3.14159, stage: "Collaborator", repoName: 4, sessionCount: 9, filePath: "/x", title: "secret",
      "C:\\Users\\me": 1, nested: { depth: 2, user_email: 5 }, list: [1, 2],
    }, "f.json");
    const values = must(out.values, "the kept values");
    const keys = values.map((v) => v.key);
    expect(keys).toEqual(["score", "stage", "nested › depth"]);
    expect(values[0].value).toBe(3.14);
    expect(out.fileName).toBe("f.json");
  });
});

describe("profile files and team packs", () => {
  const person = SAMPLE_RESPONSES[0];
  it("reads back a profile file", () => {
    expect(parseHubJson(JSON.parse(JSON.stringify(profileFile(person))), "p")).toEqual({ profiles: [person], skipped: {} });
  });
  it("refuses a profile file from a newer version with a clear message", () => {
    const r = parseHubJson({ schema: "cvh.profile/3", profile: person }, "p");
    expect(r.profiles).toEqual([]);
    expect(r.error).toMatch(/newer version/);
  });
  it("flags an incomplete profile file", () => {
    expect(parseHubJson({ schema: "cvh.profile/1", profile: { id: "x" } }, "p").error).toBe("The profile file is incomplete: unknown role.");
  });
  it("reads back a team pack and drops invalid entries", () => {
    const pack = JSON.parse(JSON.stringify(teamPack(SAMPLE_RESPONSES.slice(0, 3), [], DEFAULT_SETTINGS)));
    pack.profiles.push({ id: "broken" });
    pack.metrics.push({ login: 5 });
    const r = parseHubJson(pack, "t");
    expect(r.profiles).toHaveLength(3);
    expect(r.metrics).toEqual([]);
    expect(r.settings).toEqual(DEFAULT_SETTINGS);
    expect(r.skipped).toEqual({ "profile: unknown role": 1, "usage row without a login or day counts": 1 });
  });
  it("keeps the lead's manual pairs in the team pack and drops broken ones", () => {
    const pack = JSON.parse(JSON.stringify(teamPack([], [], DEFAULT_SETTINGS, [{ login: "jdoe_acme", handle: "jdoe" }])));
    pack.handleLinks.push({ login: "x" }, "y");
    expect(parseHubJson(pack, "t").handleLinks).toEqual([{ login: "jdoe_acme", handle: "jdoe" }]);
  });
  it("never saves the match key in a team pack", () => {
    const pack = teamPack([], [{ login: "a", days: 1, activeDays: 1, interactions: 0, generations: 0, acceptances: 0, usedAgent: false, usedChat: false, lastDay: "", matchKey: "b" }], DEFAULT_SETTINGS);
    expect(pack.metrics[0]).not.toHaveProperty("matchKey");
  });
  it("reads an old team pack that still has boardName and no new settings", () => {
    const r = parseHubJson({ schema: "cvh.teampack/1", settings: { boardName: "Platform" }, profiles: [], metrics: [] }, "t");
    expect(r.settings).toMatchObject({ circleName: "Platform", visibility: "team", minTeam: 5, minDepartment: 5, handleSuffix: "" });
  });
  it("keeps the team sizes a team pack saved (ADR-0044)", () => {
    const r = parseHubJson({ schema: "cvh.teampack/1", settings: { circleName: "Platform", minTeam: 1, minDepartment: 3 }, profiles: [], metrics: [] }, "t");
    expect(r.settings).toMatchObject({ minTeam: 1, minDepartment: 3 });
    expect(r.handleLinks).toEqual([]);
  });
  it("an older team pack without the lead keeps the current lead and count choice (PR #20 review)", () => {
    const r = parseHubJson({ schema: "cvh.teampack/2", settings: { circleName: "Platform" }, profiles: [] }, "t");
    expect(r.missingSettings).toEqual(["lead", "countLead", "costs", "members", "handleSuffix"]);
    const current = { ...DEFAULT_SETTINGS, lead: "lee", countLead: false };
    expect(packSettings(r.settings!, current, r.missingSettings)).toMatchObject({ circleName: "Platform", lead: "lee", countLead: false });
    const full = parseHubJson(JSON.parse(JSON.stringify(teamPack([], [], { ...DEFAULT_SETTINGS, lead: "ana" }))), "t");
    expect(full.missingSettings).toEqual([]);
    expect(packSettings(full.settings!, current, full.missingSettings)).toMatchObject({ lead: "ana", countLead: true });
  });
  it("a pack with empty or no settings brings no settings, so the page keeps its own Circle", () => {
    expect(parseHubJson({ schema: "cvh.teampack/2", settings: {}, profiles: [] }, "t").settings).toBeUndefined();
    expect(parseHubJson({ schema: "cvh.teampack/2", profiles: [] }, "t").settings).toBeUndefined();
  });
  it("drops tip ticks from a hand-made team pack", () => {
    const pack = JSON.parse(JSON.stringify(teamPack(SAMPLE_RESPONSES.slice(0, 1), [], DEFAULT_SETTINGS)));
    pack.profiles[0].tipMarks = { "t-1": "done" };
    expect(parseHubJson(pack, "t").profiles[0]).not.toHaveProperty("tipMarks");
  });
  it("accepts a minor version of the current major and refuses a newer major", () => {
    expect(parseHubJson({ schema: "cvh.teampack/2.3", profiles: [] }, "t").error).toBeUndefined();
    expect(parseHubJson({ schema: "cvh.teampack/3", profiles: [] }, "t").error).toMatch(/newer version/);
    expect(parseHubJson({ schema: "cvh.teampack/0", profiles: [] }, "t").error).toMatch(/doesn't know/);
  });
  it("reads plain row arrays as profiles and skips rows without a known role or team", () => {
    const r = parseHubJson([{ role: "Developer", team: "A", u1: "daily" }, { role: "Wizard", team: "B" }, { role: "Developer", team: " " }], "row");
    expect(r.profiles).toHaveLength(1);
    expect(r.profiles[0]).toMatchObject({ id: "row-0", team: "A", department: "Unassigned", answers: { u1: "daily" } });
    expect(r.skipped).toEqual({ "unknown role": 1, "no team": 1 });
  });
});

describe("version 2 files (step 3b)", () => {
  const person = SAMPLE_RESPONSES[0];
  const fluency = { fileName: "f.json", importedAt: "2026-12-01T00:00:00Z", format: "cli-fluency", categories: [{ qid: "f1", name: "Prompting", stage: 2, evidence: [], tips: [] }] };
  it("writes version 2 with the Circle the member saw, and reads it back onto the profile", () => {
    const file = JSON.parse(JSON.stringify(profileFile(person, { name: "Platform", visibility: "team", minTeam: 1 })));
    expect(file.schema).toBe("cvh.profile/2");
    expect(file.circle).toEqual({ name: "Platform", visibility: "team", minTeam: 1 });
    expect(parseHubJson(file, "p").profiles[0].sharedWith).toEqual({ name: "Platform", visibility: "team", minTeam: 1 });
  });
  it("reads a version 1 profile with one Fluency export as a list of one", () => {
    const r = parseHubJson({ schema: "cvh.profile/1", profile: { ...person, fluency } }, "p");
    expect(r.profiles[0].fluency).toHaveLength(1);
    expect(r.profiles[0].fluency?.[0].fileName).toBe("f.json");
  });
  it("keeps up to five machines, with their labels, and drops broken entries", () => {
    const list = [...Array(7)].map((_, i) => ({ ...fluency, machine: `  PC ${i} ` }));
    list.splice(1, 0, { fileName: 5 } as never);
    const r = parseHubJson({ schema: "cvh.profile/2", profile: { ...person, fluency: list } }, "p");
    expect(r.profiles[0].fluency?.map((f) => f.machine)).toEqual(["PC 0", "PC 1", "PC 2", "PC 3"]);
  });
  it("keeps one context note per subject, trimmed and capped, and drops unknown subjects", () => {
    const notes = [{ about: "usage", text: " two laptops " }, { about: "usage", text: "on leave" }, { about: "salary", text: "x" }, { about: "fluency", text: "f".repeat(900) }, { about: "self-assessment", text: "  " }];
    const r = parseHubJson({ schema: "cvh.profile/2", profile: { ...person, notes } }, "p");
    expect(r.profiles[0].notes).toEqual([{ about: "usage", text: "on leave" }, { about: "fluency", text: "f".repeat(500) }]);
  });
  it("keeps only done and skip tip ticks", () => {
    const r = parseHubJson({ schema: "cvh.profile/2", profile: { ...person, tipMarks: { a: "done", b: "skip", c: "maybe", d: 1 } } }, "p");
    expect(r.profiles[0].tipMarks).toEqual({ a: "done", b: "skip" });
  });
  it("leaves tip ticks out of a team pack and writes version 2", () => {
    const pack = teamPack([{ ...person, tipMarks: { a: "done" } }], [], DEFAULT_SETTINGS);
    expect(pack.schema).toBe("cvh.teampack/2");
    expect(pack.profiles[0]).not.toHaveProperty("tipMarks");
  });
  it("never writes the in-memory sharedWith inside the profile itself", () => {
    const file = profileFile({ ...person, sharedWith: { name: "Old", visibility: "person", minTeam: 1 } });
    expect(file.profile).not.toHaveProperty("sharedWith");
    expect(file).not.toHaveProperty("circle");
  });
  it("a __proto__ key in answers or Fluency maps changes no prototype", () => {
    const raw = JSON.parse('{"schema":"cvh.profile/2","profile":{"id":"x","submittedAt":"","role":"Developer","team":"A","answers":{"__proto__":["polluted"]},"fluency":[{"fileName":"f","importedAt":"","values":[],"signals":{"surfaces":{"__proto__":{"polluted":1}}}}]}}');
    parseHubJson(raw, "p");
    expect(({} as Record<string, unknown>).polluted).toBeUndefined();
    expect(Object.prototype).not.toHaveProperty("polluted");
  });
});

describe("team pack with canonical rows, scopes and the secret (A0)", () => {
  it("round-trips activity, scopes and the secret; file names and match keys stay out", async () => {
    const { teamPack, parseHubJson } = await import("@/data/files");
    const { DEFAULT_SETTINGS } = await import("@/data/assessment");
    const activity = [{ person_key: "kite", tool: "github-copilot", date: "2026-11-28", surfaces: ["chat" as const], credits_used: 2, vendor_phase: "No Cohort" }];
    const scopes = [{ id: "team:heron", kind: "team" as const, name: "Heron", members: ["kite"], repos: [], baseline: { start: "2026-11-01", end: "2026-11-28", setOn: "2026-11-29T00:00:00Z", values: { people: 5, phase_median: null } } }];
    const secret = "c".repeat(64);
    const metric = { login: "kite", days: 1, activeDays: 1, usedAgent: false, usedChat: true, lastDay: "2026-11-28", file: "nov.ndjson", matchKey: "kite" };
    const pack = JSON.parse(JSON.stringify(teamPack([], [metric], DEFAULT_SETTINGS, [], undefined, { activity, scopes, secret })));
    expect(pack.metrics[0]).not.toHaveProperty("file");
    expect(pack.metrics[0]).not.toHaveProperty("matchKey");
    const res = parseHubJson(pack, "t");
    expect(res.activity).toEqual(activity);
    expect(res.scopes).toEqual(scopes);
    expect(res.secret).toBe(secret);
  });
  it("leaves out empty parts, skips unreadable rows and a bad secret", async () => {
    const { teamPack, parseHubJson } = await import("@/data/files");
    const { DEFAULT_SETTINGS } = await import("@/data/assessment");
    const pack = teamPack([], [], DEFAULT_SETTINGS, [], undefined, {});
    expect(pack).not.toHaveProperty("activity");
    expect(pack).not.toHaveProperty("secret");
    const res = parseHubJson({ schema: "cvh.teampack/2", profiles: [], activity: [{ person_key: "a", tool: "github-copilot", date: "nope", surfaces: [] }, { person_key: "a", tool: "github-copilot", date: "2026-13-01", surfaces: [] }], scopes: [{ id: "x" }], secret: "short" }, "t");
    expect(res.activity).toBeUndefined();
    expect(res.secret).toBeUndefined();
    expect(res.skipped).toMatchObject({ "usage day that can't be read": 2, "team or project that can't be read": 1 });
  });
});

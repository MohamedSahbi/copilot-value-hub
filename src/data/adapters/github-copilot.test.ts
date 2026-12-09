import { describe, expect, it } from "vitest";
import { githubCopilotAdapter, usedCompletion, vendorPhase } from "@/data/adapters/github-copilot";

const line = (extra: Record<string, unknown> = {}) => ({ user_login: "Finch-Dev", day: "2026-11-03", used_copilot_code_review_active: false, totals_by_feature: [], ...extra });

describe("GitHub Copilot adapter (ADR-0042, spec section 3)", () => {
  it("maps the used_* flags to surfaces", () => {
    const { activity } = githubCopilotAdapter.read([line({
      used_chat: true, used_agent: true, used_cli: true, used_copilot_cloud_agent: true, used_copilot_code_review_active: true,
      used_copilot_code_review_passive: true, used_copilot_app: true, used_local_byok: true,
    })]);
    expect(activity).toHaveLength(1);
    // used_agent is agent mode in the chat panel: chat. Pair needs agent edits (decision 152).
    expect([...activity[0].surfaces].sort()).toEqual(["app", "chat", "cli", "cloud_agent", "code_review_active", "code_review_passive"]);
    expect(activity[0]).toMatchObject({ person_key: "finch-dev", tool: "github-copilot", date: "2026-11-03" });
  });
  it("reads the older used_copilot_coding_agent, and the VS Code Agents window as chat", () => {
    const { activity } = githubCopilotAdapter.read([line({ used_copilot_coding_agent: true, used_vscode_agent: true })]);
    expect([...activity[0].surfaces].sort()).toEqual(["chat", "cloud_agent"]);
  });
  it("AT-01: a null code review flag adds no surface, logs a warning and sets nothing to 0", () => {
    const { activity, warnings } = githubCopilotAdapter.read([line({ used_copilot_code_review_active: null })]);
    expect(activity[0].surfaces).toEqual([]);
    expect(activity[0].credits_used).toBeNull();
    expect(warnings["no code review signal on some days"]).toBe(1);
  });
  it("V-02: completion comes from totals_by_feature with feature code_completion", () => {
    expect(usedCompletion(line({ totals_by_feature: [{ feature: "code_completion", code_generation_activity_count: 4 }] }))).toBe(true);
    expect(usedCompletion(line({ totals_by_feature: [{ feature: "code_completion", code_generation_activity_count: 0 }] }))).toBe(false);
    expect(usedCompletion(line({ totals_by_feature: [{ feature: "copilot_app", code_generation_activity_count: 4 }] }))).toBe(false);
    expect(usedCompletion({ day: "2026-11-03" })).toBeNull();
    const { activity, warnings } = githubCopilotAdapter.read([{ user_login: "a", day: "2026-11-03" }]);
    expect(activity[0].surfaces).toEqual([]);
    expect(warnings["no completion signal on some days (no totals_by_feature)"]).toBe(1);
  });
  it("Pair comes from agent edits written to files (feature agent_edit), as in GitHub's phases; agent mode chat alone is chat", () => {
    const edits = githubCopilotAdapter.read([line({ used_agent: true, totals_by_feature: [{ feature: "chat_panel_agent_mode", user_initiated_interaction_count: 3 }, { feature: "agent_edit", code_generation_activity_count: 2 }] })]);
    expect([...edits.activity[0].surfaces].sort()).toEqual(["chat", "ide_agent"]);
    const talk = githubCopilotAdapter.read([line({ used_agent: true, totals_by_feature: [{ feature: "chat_panel_agent_mode", user_initiated_interaction_count: 3 }] })]);
    expect(talk.activity[0].surfaces).toEqual(["chat"]);
    const none = githubCopilotAdapter.read([line({ totals_by_feature: [{ feature: "agent_edit", code_generation_activity_count: 0, code_acceptance_activity_count: 0 }] })]);
    expect(none.activity[0].surfaces).not.toContain("ide_agent");
  });
  it("reads the report window fields without listing them as unknown", () => {
    expect(githubCopilotAdapter.read([line({ report_start_day: "2026-11-11", report_end_day: "2026-12-08" })]).warnings).toEqual({});
  });
  it("AT-12: a field it doesn't know is listed, and the line still loads", () => {
    const { activity, warnings } = githubCopilotAdapter.read([line({ used_teleport: true, totals_by_new_thing: [] })]);
    expect(activity).toHaveLength(1);
    expect(warnings["field not read: used_teleport"]).toBe(1);
    expect(Object.keys(warnings).some((w) => w.includes("totals_by_new_thing"))).toBe(false);
  });
  it("keeps credits as the tool's unit, and leaves them null when missing", () => {
    expect(githubCopilotAdapter.read([line({ ai_credits_used: 12.5 })]).activity[0].credits_used).toBe(12.5);
    expect(githubCopilotAdapter.read([line({ ai_credits_used: "12" })]).activity[0].credits_used).toBeNull();
  });
  it("keeps GitHub's phase label raw, from the object or a plain string", () => {
    expect(vendorPhase({ ai_adoption_phase: { phase: "Phase 2", phase_number: 2, version: "v1" } })).toBe("Phase 2");
    expect(vendorPhase({ ai_adoption_phase: { phase_number: 3, version: "v1" } })).toBe("Phase 3");
    expect(vendorPhase({ ai_adoption_phase: "No Cohort" })).toBe("No Cohort");
    expect(vendorPhase({})).toBeNull();
  });
  it("skips lines without a login or a day, and counts them", () => {
    const { activity, warnings } = githubCopilotAdapter.read([
      { day: "2026-11-03" }, { user_login: "a" }, { user_login: "a", day: "3 Nov" }, { user_login: "a", day: "2026-13-01" }, { user_login: "a", day: "2026-02-30" },
    ]);
    expect(activity).toEqual([]);
    expect(warnings).toMatchObject({ "skipped: a line without a login": 1, "skipped: a line without a day": 4 });
  });
  it("one person's day twice in a file counts once, the later line winning", () => {
    const { activity } = githubCopilotAdapter.read([line({ used_chat: true }), line({ used_cli: true })]);
    expect(activity).toHaveLength(1);
    expect(activity[0].surfaces).toEqual(["cli"]);
  });
  it("declares what it fills", () => {
    expect(githubCopilotAdapter.fills.ToolActivityDay).toContain("vendor_phase");
  });
});

describe("code review from totals_by_feature (decision 154)", () => {
  const review = (feature: string) => ({ feature, user_initiated_interaction_count: 1 });
  it("reads code_review_active and code_review_passive feature entries, with no warning", () => {
    const { activity, warnings } = githubCopilotAdapter.read([{ user_login: "a", day: "2026-11-03", totals_by_feature: [review("code_review_active"), review("code_review_passive")] }]);
    expect([...activity[0].surfaces].sort()).toEqual(["code_review_active", "code_review_passive"]);
    expect(warnings["no code review signal on some days"]).toBeUndefined();
  });
  it("a feature list without code review is not reported, not 'not used': the warning stays", () => {
    const { warnings } = githubCopilotAdapter.read([{ user_login: "a", day: "2026-11-03", totals_by_feature: [review("chat"), review("vscode_agent")] }]);
    expect(warnings["no code review signal on some days"]).toBe(1);
  });
  it("chat and vscode_agent in the newer report shape add no phase surface (ADR-0047)", () => {
    const { activity } = githubCopilotAdapter.read([{ user_login: "a", day: "2026-11-03", totals_by_feature: [review("chat"), review("vscode_agent")] }]);
    expect(activity[0].surfaces).toEqual([]);
  });
});

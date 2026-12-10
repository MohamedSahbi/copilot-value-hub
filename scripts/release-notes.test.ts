import { describe, expect, it } from "vitest";
import { MAX_TITLE, ROADMAP_FILE, checkReleaseNotes } from "./release-notes.ts";

const short = "feat: add the team board";

describe("checkReleaseNotes", () => {
  it("skips titles that never reach the changelog", () => {
    expect(checkReleaseNotes("docs: ".padEnd(200, "x"), "", [])).toEqual({ ok: true, skipped: true });
    expect(checkReleaseNotes("chore(main): release 0.1.4", "", [])).toEqual({ ok: true, skipped: true });
  });

  it("passes a short feat title that updates Coming next", () => {
    expect(checkReleaseNotes(short, "", ["src/x.ts", ROADMAP_FILE])).toEqual({ ok: true });
  });

  it("passes a fix with a No roadmap change line and a reason", () => {
    expect(checkReleaseNotes("fix: keep cleared costs cleared", "## How to test\n- **No roadmap change:** a small fix", [])).toEqual({ ok: true });
    expect(checkReleaseNotes("fix(me)!: x", "No roadmap change: bug fix", [])).toEqual({ ok: true });
  });

  it("fails without a roadmap change or a reason, also for the placeholder or a comment", () => {
    for (const body of ["", "No roadmap change:", "No roadmap change: <reason>", "<!-- No roadmap change: x -->"]) {
      const r = checkReleaseNotes(short, body, ["src/x.ts"]);
      expect(r.ok).toBe(false);
      if (!r.ok) expect(r.reasons).toEqual([expect.stringContaining("Coming next")]);
    }
  });

  it("fails a title longer than the limit, and says both problems at once", () => {
    const long = "feat: ".padEnd(MAX_TITLE + 1, "x");
    expect(checkReleaseNotes("feat: ".padEnd(MAX_TITLE, "x"), "", [ROADMAP_FILE]).ok).toBe(true);
    const r = checkReleaseNotes(long, "", []);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.reasons).toHaveLength(2);
  });
});

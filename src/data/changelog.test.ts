import { describe, expect, it } from "vitest";
import changelog from "../../CHANGELOG.md?raw";
import { groupChanges, parseChangelog, plainText } from "@/data/changelog";

const SAMPLE = `# Changelog

## [0.2.0](https://github.com/o/r/compare/v0.1.1...v0.2.0) (2026-12-20)


### ⚠ BREAKING CHANGES

* team packs v3 ([#50](https://github.com/o/r/issues/50))
* remove the old export ([#52](https://github.com/o/r/issues/52))
* drop the v1 profile file

### Features

* team packs v3 ([#50](https://github.com/o/r/issues/50)) ([9f9f9f9](https://github.com/o/r/commit/9f9f9f9))
* Investment: costs per team ([#51](https://github.com/o/r/issues/51))
* remove the old export ([#52](https://github.com/o/r/issues/52)) ([5252525](https://github.com/o/r/commit/5252525))
* drop the v1 profile file ([#53](https://github.com/o/r/issues/53))
* **ui/board:** wider cards ([#54](https://github.com/o/r/issues/54))
* **board:** shorter questions on a phone ([#48](https://github.com/o/r/issues/48)) ([abc1234](https://github.com/o/r/commit/abc1234))
* remove the old export button ([#49](https://github.com/o/r/issues/49)) ([def5678](https://github.com/o/r/commit/def5678))


### Bug Fixes

* keep \`costs\` cleared ([#47](https://github.com/o/r/issues/47)) ([0a1b2c3](https://github.com/o/r/commit/0a1b2c3)), closes [#40](https://github.com/o/r/issues/40)

* update dependencies ([#60](https://github.com/o/r/issues/60))
* update dependencies ([#61](https://github.com/o/r/issues/61))

### Reverts

* "feat: a thing that went wrong" ([1234567](https://github.com/o/r/commit/1234567))

### Miscellaneous Chores

* tidy up

## 0.1.0 (2026-12-07)

### Features

* first release ([#25](https://github.com/o/r/issues/25))
`;

describe("parseChangelog", () => {
  const releases = parseChangelog(SAMPLE);

  it("reads each version, newest first, with its date", () => {
    expect(releases.map((r) => [r.version, r.date])).toEqual([["0.2.0", "2026-12-20"], ["0.1.0", "2026-12-07"]]);
  });

  it("sorts changes into Added, Removed, Fixed, Changed and Other, with their PR numbers and no markdown", () => {
    expect(releases[0].changes).toEqual([
      { kind: "changed", text: "Team packs v3", pr: 50 },
      { kind: "removed", text: "Remove the old export", pr: 52 },
      { kind: "removed", text: "Drop the v1 profile file", pr: 53 },
      { kind: "added", text: "Investment: costs per team", pr: 51 },
      { kind: "added", text: "Wider cards", pr: 54 },
      { kind: "added", text: "Shorter questions on a phone", pr: 48 },
      { kind: "removed", text: "Remove the old export button", pr: 49 },
      { kind: "fixed", text: "Keep costs cleared", pr: 47 },
      { kind: "fixed", text: "Update dependencies", pr: 60 },
      { kind: "fixed", text: "Update dependencies", pr: 61 },
      { kind: "removed", text: "A thing that went wrong" },
      { kind: "other", text: "Tidy up" },
    ]);
  });

  it("groups a release's changes in display order", () => {
    expect(groupChanges(releases[0].changes).map((g) => [g.label, g.items.length])).toEqual([
      ["Added", 3], ["Changed", 1], ["Removed", 4], ["Fixed", 3], ["Other", 1],
    ]);
  });

  it("skips lines it does not understand and anything before the first version", () => {
    expect(parseChangelog("* stray\n<script>x</script>\n## not a version\n")).toEqual([]);
    expect(parseChangelog("## 1.0.0\n<b>raw</b>\n* <b>ok</b>")).toEqual([{ version: "1.0.0", changes: [{ kind: "other", text: "<b>ok</b>" }] }]);
  });

  it("reads the repo's own CHANGELOG.md, with every release dated", () => {
    const own = parseChangelog(changelog);
    expect(own.length).toBeGreaterThan(0);
    for (const r of own) expect(r.date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it("keeps a release with nothing to show, so the page can say so", () => {
    expect(parseChangelog("## 0.3.0 (2027-01-05)\n\n### Miscellaneous Chores\n")).toEqual([{ version: "0.3.0", date: "2027-01-05", changes: [] }]);
  });
});

describe("plainText", () => {
  it("keeps link words and drops bold, code and emphasis marks", () => {
    expect(plainText("**a:** see [the doc](x) and `code` _now_")).toBe("a: see the doc and code now");
  });
});

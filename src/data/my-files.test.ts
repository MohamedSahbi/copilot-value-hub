import { mkdirSync, mkdtempSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { copyInto, findMyFiles, fluencyFileName, kindOf } from "../../public/delivery-kit/copilot-value-hub/scripts/gather-my-files.mjs";
import { kindOfText, sortMyFiles } from "@/data/my-files";

// "Load my files" (decision 183) and the kit's gather-my-files.mjs sort files the same way, by what is inside them.
// Small inline files (test-data/load-my-files/ is for checking by hand).
const PROFILE = JSON.stringify({ schema: "cvh.profile/2", exportedAt: "2026-11-30T10:00:00Z", profile: { id: "r-1", handle: "dev-ana-sample" } }, null, 2);
const PACK = JSON.stringify({ schema: "cvh.teampack/2", profiles: [] });
const FLUENCY = JSON.stringify({ overallStage: 2, categories: [{ category: "Prompt Engineering", stage: 2 }] }, null, 2);
const USAGE = '{"user_login":"dev-ana-sample","day":"2026-11-01"}\n{"user_login":"dev-bo-sample","day":"2026-11-01"}\n';
const CSV = "team_key,repo_key,week_start,prs_merged\nHeron,,2026-11-02,3\n";
const OTHER = '{"note":"not a hub file"}';

const fixtures: [string, string | null][] = [
  [PROFILE, "profile"], [PACK, "teampack"], [FLUENCY, "fluency"], [USAGE, "usage"], [CSV, null], [OTHER, null],
  ["\uFEFF" + PROFILE, "profile"],
  ['{"user":{"login":"a"},"day":"2026-11-01"}', "usage"],
  ["{ not json", null],
  ["", null],
];

describe("sorting my files", () => {
  it("tells each kind by its content, the same in the page and in the kit's script", () => {
    for (const [text, kind] of fixtures) {
      expect(kindOfText(text)).toBe(kind);
      expect(kindOf(text)).toBe(kind);
    }
  });

  it("sorts a picked folder, leaving hidden folders and the delivery file out", async () => {
    const file = (path: string, text: string) => {
      const f = new File([text], path.split("/").at(-1)!);
      Object.defineProperty(f, "webkitRelativePath", { value: path });
      return f;
    };
    const sorted = await sortMyFiles([
      file("data/me/profile-ana.json", PROFILE), file("data/me/fluency-laptop.json", FLUENCY), file("data/me/usage.ndjson", USAGE),
      file("data/me/team-pack.json", PACK), file("data/delivery.csv", CSV), file("data/.git-history/x.json", PROFILE), file("data/me/notes.txt", PROFILE),
    ]);
    expect(sorted.profiles.map((f) => f.name)).toEqual(["profile-ana.json"]);
    expect(sorted.fluency.map((f) => f.name)).toEqual(["fluency-laptop.json"]);
    expect(sorted.usage.map((f) => f.name)).toEqual(["usage.ndjson"]);
    expect(sorted.teampacks).toEqual(["team-pack.json"]);
    expect(sorted.other).toEqual(["delivery.csv"]);
  });
});

describe("the kit's gather-my-files script", () => {
  it("copies profile files and usage exports from the top of a folder, never team packs", () => {
    const from = mkdtempSync(join(tmpdir(), "cvh-downloads-"));
    for (const [name, text] of [["profile-ana-1.json", PROFILE], ["profile-ana-2.json", PROFILE.replace("11-30", "10-02")], ["usage.ndjson", USAGE], ["team-pack.json", PACK], ["other.json", OTHER], ["fluency.json", FLUENCY]]) writeFileSync(join(from, name), text);
    mkdirSync(join(from, "sub"));
    writeFileSync(join(from, "sub", "profile-deep.json"), PROFILE);
    const found = findMyFiles(from);
    // Only the top of the folder; an AI Fluency file there is left too: the script makes a fresh one per computer.
    expect(found.copy.map((f: { kind: string }) => f.kind).sort()).toEqual(["profile", "profile", "usage"]);
    expect(found.teampacks).toBe(1);
    expect(found.other).toBe(2);
    const to = mkdtempSync(join(tmpdir(), "cvh-me-"));
    expect(copyInto(found.copy, to)).toHaveLength(3);
    // A rerun leaves files that are already there alone.
    expect(copyInto(found.copy, to)).toHaveLength(0);
    expect(readdirSync(to).sort()).toEqual(["profile-ana-1.json", "profile-ana-2.json", "usage.ndjson"]);
    // With a handle, a colleague's profile file stays where it is.
    expect(findMyFiles(from, "@Dev-Ana-Sample").copy).toHaveLength(3);
    const lead = findMyFiles(from, "dev-bo-sample");
    expect(lead.copy.map((f: { kind: string }) => f.kind)).toEqual(["usage"]);
    expect(lead.others).toBe(2);
  });

  it("names the AI Fluency file after the computer, so a rerun replaces it", () => {
    expect(fluencyFileName("Rowans-MacBook-Pro.local")).toBe("fluency-rowans-macbook-pro.json");
    expect(fluencyFileName("WORK PC 01")).toBe("fluency-work-pc-01.json");
    expect(fluencyFileName("???")).toBe("fluency-this-computer.json");
  });

  it("is packed in the kit's zip with its steps", () => {
    const zip = readFileSync(resolve(import.meta.dirname, "../../scripts/make-kit-zip.mjs"), "utf8");
    expect(zip).toContain("scripts/gather-my-files.mjs");
    expect(zip).toContain("references/my-files.md");
    expect(zip).toContain("references/delivery-file.md");
  });
});

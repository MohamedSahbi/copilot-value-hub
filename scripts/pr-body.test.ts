import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { checkPrBody } from "./pr-body.ts";

const template = readFileSync(new URL("../.github/pull_request_template.md", import.meta.url), "utf8");

describe("checkPrBody", () => {
  it("fails an empty body", () => {
    expect(checkPrBody("").ok).toBe(false);
    expect(checkPrBody(null).ok).toBe(false);
  });

  it("fails the untouched template", () => {
    expect(checkPrBody(template)).toMatchObject({ ok: false, reason: expect.stringContaining("empty template") });
  });

  it("passes the template with steps filled in", () => {
    const body = template.replace("1.\n2.", "1. Open the demo.\n2. See the Demo bar.");
    expect(checkPrBody(body)).toEqual({ ok: true, how: "steps" });
  });

  it("passes a No test data line with a reason, also inside the section", () => {
    expect(checkPrBody("## How to test\n\nNo test data: CI only.")).toEqual({ ok: true, how: "no-test-data" });
    expect(checkPrBody("Some text\n- No test data: docs only")).toEqual({ ok: true, how: "no-test-data" });
  });

  it("fails No test data without a reason, and the line only in a comment", () => {
    expect(checkPrBody("## How to test\n\nNo test data:").ok).toBe(false);
    expect(checkPrBody('## How to test\n<!-- Write "No test data: <reason>". -->').ok).toBe(false);
  });

  it("only reads the How to test section, not the next one", () => {
    expect(checkPrBody("## How to test\n\n1.\n\n## Checks\n\n- [x] lint").ok).toBe(false);
  });

  it("keeps sub-headings inside the section", () => {
    expect(checkPrBody("## How to test\n\n### Steps\n1. Load it\n\n## Checks")).toEqual({ ok: true, how: "steps" });
    expect(checkPrBody("## How to test\n\n### Steps\n\n## Checks\n- [x] lint").ok).toBe(false);
  });

  it("counts a step that starts with an issue number", () => {
    expect(checkPrBody("## How to test\n\n#33 shows the fix on the board")).toEqual({ ok: true, how: "steps" });
  });

  it("fails the copied placeholder reason", () => {
    expect(checkPrBody("No test data: <reason>").ok).toBe(false);
    expect(checkPrBody("## How to test\n\nNo test data: <reason>").ok).toBe(false);
  });

  it("accepts a bold or quoted No test data line", () => {
    expect(checkPrBody("**No test data:** docs only")).toEqual({ ok: true, how: "no-test-data" });
    expect(checkPrBody("> No test data: CI only")).toEqual({ ok: true, how: "no-test-data" });
  });

  it("handles Windows line ends", () => {
    expect(checkPrBody("## How to test\r\n\r\n1. Load the file.\r\n")).toEqual({ ok: true, how: "steps" });
  });

  it("passes the release PR: changelog body ending with the footer from release-please-config.json", () => {
    const config = JSON.parse(readFileSync(new URL("../release-please-config.json", import.meta.url), "utf8"));
    const changelog = ":robot: I have created a release *beep* *boop*\n---\n\n## [0.1.2](https://example.test) (2026-12-08)\n\n### Features\n\n* a feature\n\n---\n";
    expect(checkPrBody(changelog).ok).toBe(false);
    expect(checkPrBody(changelog + config["pull-request-footer"])).toEqual({ ok: true, how: "no-test-data" });
  });

  it("accepts the colon outside the bold: **No test data**: reason", () => {
    expect(checkPrBody("**No test data**: docs only")).toEqual({ ok: true, how: "no-test-data" });
    expect(checkPrBody("__No test data__: CI only")).toEqual({ ok: true, how: "no-test-data" });
    expect(checkPrBody("**No test data**:").ok).toBe(false);
  });

  it("fails the placeholder reason in backticks or quotes", () => {
    expect(checkPrBody("No test data: `<reason>`").ok).toBe(false);
    expect(checkPrBody('No test data: "<reason>"').ok).toBe(false);
  });

  it("does not count a bare heading line as a step", () => {
    expect(checkPrBody("## How to test\n\n###\n\n## Checks").ok).toBe(false);
    expect(checkPrBody("## How to test\n\n###\n1. Load it")).toEqual({ ok: true, how: "steps" });
  });

  it("needs a step besides the Test data line", () => {
    expect(checkPrBody("## How to test\n\nTest data: `test-data/charts/`\n\n1.\n2.\n\n## Checks").ok).toBe(false);
    expect(checkPrBody("## How to test\n\nTest data: `test-data/charts/`\n\n1. Load both files on Files & data.")).toEqual({ ok: true, how: "steps" });
    expect(checkPrBody("## How to test\n\nLoad both files on Files & data and open Investment.")).toEqual({ ok: true, how: "steps" });
  });

  it("does not count a decorated Test data line as a step", () => {
    expect(checkPrBody("## How to test\n\n**Test data:** `test-data/x/`\n\n1.\n2.").ok).toBe(false);
    expect(checkPrBody("## How to test\n\n- Test data: `test-data/x/`\n> Test data: x").ok).toBe(false);
  });

  it("does not count other empty list items as steps", () => {
    expect(checkPrBody("## How to test\n\n1)\n- [ ]\n+\n* [x]").ok).toBe(false);
  });

  it("needs a reason with letters or numbers", () => {
    expect(checkPrBody("No test data: -").ok).toBe(false);
    expect(checkPrBody("No test data: (<reason>)").ok).toBe(false);
    expect(checkPrBody("No test data: CI only")).toEqual({ ok: true, how: "no-test-data" });
  });
});

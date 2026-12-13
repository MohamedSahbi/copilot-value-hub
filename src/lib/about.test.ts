import { describe, expect, it } from "vitest";
import { REPO_URL, feedbackUrl, oldVersionUrl, pullUrl, releaseUrl } from "@/lib/about";

describe("releaseUrl", () => {
  it("links a version to its release tag", () => {
    expect(releaseUrl("0.1.0")).toBe(`${REPO_URL}/releases/tag/v0.1.0`);
    expect(releaseUrl("0.2.0-beta.1")).toBe(`${REPO_URL}/releases/tag/v0.2.0-beta.1`);
  });
  it("falls back to the release list for anything else", () => {
    for (const v of ["", "dev", "1.0", "v1.0.0", "1.0.0/../x"]) expect(releaseUrl(v)).toBe(`${REPO_URL}/releases`);
  });
});

describe("feedbackUrl", () => {
  it("opens the feedback form with only the version filled in", () => {
    const url = new URL(feedbackUrl("0.1.2"));
    expect(`${url.origin}${url.pathname}`).toBe(`${REPO_URL}/issues/new`);
    expect([...url.searchParams.entries()]).toEqual([["template", "feedback.yml"], ["labels", "feedback"], ["version", "0.1.2"]]);
  });
  it("escapes an odd version instead of adding fields", () => {
    expect(new URL(feedbackUrl("1.0.0&title=x")).searchParams.get("title")).toBeNull();
  });
});

describe("pullUrl", () => {
  it("links a PR by number", () => {
    expect(pullUrl(28)).toBe(`${REPO_URL}/pull/28`);
  });
});

describe("oldVersionUrl", () => {
  it("links the folder pages.yml sets", () => {
    expect(oldVersionUrl("classic/")).toBe("./classic/");
  });
  it("shows no link when unset, empty or not a plain folder", () => {
    expect(oldVersionUrl(undefined)).toBeUndefined();
    expect(oldVersionUrl("  ")).toBeUndefined();
    expect(oldVersionUrl("https://example.com/")).toBeUndefined();
    expect(oldVersionUrl("../x/")).toBeUndefined();
    expect(oldVersionUrl("javascript:alert(1)/")).toBeUndefined();
  });
});

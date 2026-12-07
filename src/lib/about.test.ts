import { describe, expect, it } from "vitest";
import { REPO_URL, releaseUrl } from "@/lib/about";

describe("releaseUrl", () => {
  it("links a version to its release tag", () => {
    expect(releaseUrl("0.1.0")).toBe(`${REPO_URL}/releases/tag/v0.1.0`);
    expect(releaseUrl("0.2.0-beta.1")).toBe(`${REPO_URL}/releases/tag/v0.2.0-beta.1`);
  });
  it("falls back to the release list for anything else", () => {
    for (const v of ["", "dev", "1.0", "v1.0.0", "1.0.0/../x"]) expect(releaseUrl(v)).toBe(`${REPO_URL}/releases`);
  });
});

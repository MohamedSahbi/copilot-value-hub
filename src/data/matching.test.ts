import { describe, expect, it } from "vitest";
import { SAMPLE_RESPONSES, type Response } from "@/data/assessment";
import type { UserMetric } from "@/data/files";
import { metricFor } from "@/data/files";
import { cleanSuffix, emailKey, handleKey, matchUsage, personKey, setLink } from "@/data/matching";

const usage = (login: string): UserMetric => ({ login, days: 5, activeDays: 3, interactions: 1, generations: 1, acceptances: 1, usedAgent: false, usedChat: true, lastDay: "2026-11-30" });
const person = (id: string, handle?: string, email?: string): Response => ({ ...SAMPLE_RESPONSES[0], id, handle, email });

describe("handleKey", () => {
  it("trims, drops a leading @ and lowercases", () => {
    expect(handleKey("  @OctoCat ")).toBe("octocat");
    expect(handleKey(undefined)).toBe("");
  });
  it("strips the suffix only at the end and never to nothing", () => {
    expect(handleKey("JDoe_ACME", "_acme")).toBe("jdoe");
    expect(handleKey("_acme", "_acme")).toBe("_acme");
    expect(handleKey("acme_jdoe", "_acme")).toBe("acme_jdoe");
  });
});

describe("cleanSuffix", () => {
  it("keeps a safe suffix in lowercase and drops anything else", () => {
    expect(cleanSuffix(" _ACME ")).toBe("_acme");
    expect(cleanSuffix("a b")).toBe("");
    expect(cleanSuffix("<x>")).toBe("");
    expect(cleanSuffix(5)).toBe("");
  });
});

describe("matchUsage", () => {
  const records = [person("1", "jdoe"), person("2", "Ana"), person("3", "bo"), person("4")];
  it("matches case-insensitively and lists what is left on both sides", () => {
    const m = matchUsage([usage("ANA"), usage("jdoe_acme"), usage("zed")], records, "", []);
    expect(m.unmatchedLogins.map((x) => x.login)).toEqual(["jdoe_acme", "zed"]);
    expect(m.unmatchedProfiles.map((r) => r.id)).toEqual(["1", "3", "4"]);
    expect(metricFor(m.metrics, "ana")?.login).toBe("ANA");
  });
  it("matches after stripping the suffix", () => {
    const m = matchUsage([usage("jdoe_acme")], records, "_acme", []);
    expect(m.unmatchedLogins).toEqual([]);
    expect(metricFor(m.metrics, "JDoe")?.login).toBe("jdoe_acme");
  });
  it("uses a manual pair, and ignores a pair to a handle no profile has", () => {
    const m = matchUsage([usage("zed"), usage("ghost")], records, "", [{ login: "ZED", handle: "bo" }, { login: "ghost", handle: "nobody" }]);
    expect(metricFor(m.metrics, "bo")?.login).toBe("zed");
    expect(m.unmatchedLogins.map((x) => x.login)).toEqual(["ghost"]);
  });
  it("reports a profile that two usage logins match", () => {
    const m = matchUsage([usage("jdoe"), usage("jdoe_acme")], records, "_acme", []);
    expect(m.duplicates).toEqual(["jdoe"]);
    expect(metricFor(m.metrics, "jdoe")?.login).toBe("jdoe");
  });
  it("lists a person with two profiles once", () => {
    const m = matchUsage([], [person("a", "kim"), person("b", "KIM")], "", []);
    expect(m.unmatchedProfiles.map((r) => r.id)).toEqual(["a"]);
  });
});

describe("setLink", () => {
  it("adds, replaces and removes a pair by login", () => {
    let links = setLink([], "zed", "bo");
    links = setLink(links, "ZED", "ana");
    expect(links).toEqual([{ login: "ZED", handle: "ana" }]);
    expect(setLink(links, "zed", "")).toEqual([]);
  });
});

describe("work emails (ADR-0045)", () => {
  it("cleans an email and refuses what isn't one", () => {
    expect(emailKey("  Ana.Dev@Example.COM ")).toBe("ana.dev@example.com");
    for (const bad of ["ana", "ana@example", "a b@example.com", "<a>@x.io", "a@b.c,d@e.f", 5, `${"a".repeat(120)}@x.io`]) expect(emailKey(bad)).toBe("");
  });
  it("a person is known by their handle, or by their email without one", () => {
    expect(personKey({ handle: "@Ana", email: "x@example.com" })).toBe("ana");
    expect(personKey({ email: "X@example.com" })).toBe("x@example.com");
    expect(personKey({})).toBe("");
  });
  it("matches a row named by email to the profile with that email", () => {
    const records = [person("1", "ana", "ana@example.com"), person("2", undefined, "bo@example.com"), person("3", "cy")];
    const m = matchUsage([usage("Ana@Example.com"), usage("bo@example.com"), usage("zed@example.com")], records, "", []);
    expect(m.metrics.map((x) => x.matchKey)).toEqual(["ana", "bo@example.com", undefined]);
    expect(m.unmatchedProfiles.map((r) => r.id)).toEqual(["3"]);
    expect(metricFor(m.metrics, personKey(records[1]))?.login).toBe("bo@example.com");
  });
});

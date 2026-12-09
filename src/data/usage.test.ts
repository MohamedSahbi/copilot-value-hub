import { describe, expect, it } from "vitest";
import { usagePeriod, type UserMetric } from "@/data/usage";

const row = (firstDay: string | undefined, lastDay: string): UserMetric => ({ login: "x", days: 1, activeDays: 1, usedAgent: false, usedChat: false, lastDay, ...(firstDay ? { firstDay } : {}) });

describe("usagePeriod", () => {
  it("spans the earliest first day to the latest last day", () => {
    expect(usagePeriod([row("2026-11-03", "2026-11-20"), row("2026-11-01", "2026-11-28")])).toEqual({ first: "2026-11-01", last: "2026-11-28", days: 28, aboutAMonth: true });
  });
  it("flags much less or much more than a month", () => {
    expect(usagePeriod([row("2026-11-22", "2026-11-28")])?.aboutAMonth).toBe(false);
    expect(usagePeriod([row("2026-09-01", "2026-11-28")])).toMatchObject({ days: 89, aboutAMonth: false });
    expect(usagePeriod([row("2026-11-01", "2026-11-30")])?.aboutAMonth).toBe(true);
  });
  it("ignores rows without a first day (the demo, older packs) and bad dates", () => {
    expect(usagePeriod([row(undefined, "2026-11-28")])).toBeUndefined();
    expect(usagePeriod([row("2026-11-01", "2026-11-28"), row(undefined, "2027-06-01")])?.days).toBe(28);
    expect(usagePeriod([row("row-1", "row-9")])).toBeUndefined();
    expect(usagePeriod([])).toBeUndefined();
  });
});

describe("oldest export (PR #34 review)", () => {
  it("names the export whose rows start earliest, only when there are two or more", async () => {
    const { oldestExport } = await import("@/data/usage");
    const m = (login: string, firstDay: string, lastDay: string, file?: string) => ({ login, days: 1, activeDays: 1, usedAgent: false, usedChat: false, firstDay, lastDay, ...(file ? { file } : {}) });
    expect(oldestExport([m("a", "2026-11-01", "2026-11-28", "nov.ndjson")])).toBeUndefined();
    expect(oldestExport([m("a", "2026-11-01", "2026-11-28", "nov.ndjson"), m("b", "2026-10-01", "2026-10-28", "oct.ndjson"), m("c", "2026-10-03", "2026-10-30", "oct.ndjson"), m("d", "2026-09-01", "2026-09-28")]))
      .toEqual({ file: "oct.ndjson", first: "2026-10-01", last: "2026-10-30" });
  });
});

describe("impossible days in usage rows (PR #47 review)", () => {
  it("are left out of the period and of the oldest export", async () => {
    const { oldestExport, usagePeriod } = await import("@/data/usage");
    const m = (login: string, firstDay: string, lastDay: string, file: string) => ({ login, days: 1, activeDays: 1, usedAgent: false, usedChat: false, firstDay, lastDay, file });
    const rows = [m("a", "2026-11-01", "2026-11-28", "nov.ndjson"), m("b", "2026-02-30", "2026-03-01", "bad.ndjson"), m("c", "2026-10-01", "2026-13-01", "bad.ndjson")];
    expect(usagePeriod(rows)).toMatchObject({ first: "2026-11-01", last: "2026-11-28", days: 28 });
    expect(oldestExport(rows)).toBeUndefined();
  });
});

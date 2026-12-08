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

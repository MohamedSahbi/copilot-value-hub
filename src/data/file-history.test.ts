import { describe, expect, it } from "vitest";
import { MAX_FILE_ENTRIES, addFileEntries, describeAdded, fileEntry, formatBytes, outcomeFor } from "@/data/file-history";

const f = (name: string) => fileEntry({ name, size: 10 }, "loaded", "1 profile");

describe("file history", () => {
  it("puts the newest file first, in the order they were picked", () => {
    const first = addFileEntries([], [f("a.json")]);
    const next = addFileEntries(first, [f("b.json"), f("c.json")]);
    expect(next.map((e) => e.name)).toEqual(["c.json", "b.json", "a.json"]);
  });

  it("keeps at most MAX_FILE_ENTRIES, dropping the oldest", () => {
    const many = Array.from({ length: MAX_FILE_ENTRIES + 5 }, (_, i) => f(`${i}.json`));
    const list = addFileEntries([], many);
    expect(list).toHaveLength(MAX_FILE_ENTRIES);
    expect(list[0].name).toBe(`${MAX_FILE_ENTRIES + 4}.json`);
    expect(list.at(-1)?.name).toBe("5.json");
  });

  it("gives each entry its own id", () => {
    const a = f("x.json"), b = f("x.json");
    expect(a.id).not.toBe(b.id);
  });

  it("says what a file added", () => {
    expect(describeAdded({ profiles: 1 })).toBe("1 profile");
    expect(describeAdded({ profiles: 3, users: 2, costs: true, settings: true })).toBe("3 profiles, usage for 2 users, costs, Circle settings");
    expect(describeAdded({})).toBe("nothing new");
  });

  it("sorts a file into loaded, partly loaded or not loaded", () => {
    expect(outcomeFor({ profiles: 2 }, [])).toEqual({ outcome: "loaded", detail: "2 profiles" });
    expect(outcomeFor({ users: 1 }, ["1 line skipped"])).toEqual({ outcome: "partly", detail: "usage for 1 user; 1 line skipped" });
    expect(outcomeFor({}, ["use CSV (save Excel files as CSV first)"])).toEqual({ outcome: "not-loaded", detail: "use CSV (save Excel files as CSV first)" });
    expect(outcomeFor({}, ["larger than 20 MB, not loaded", "x"])).toEqual({ outcome: "not-loaded", detail: "larger than 20 MB, not loaded; x" });
    expect(outcomeFor({ profiles: 0, settings: false }, [])).toEqual({ outcome: "not-loaded", detail: "nothing to load" });
  });

  it("shows sizes people can read", () => {
    expect(formatBytes(512)).toBe("512 B");
    expect(formatBytes(2048)).toBe("2 KB");
    expect(formatBytes(3 * 1024 * 1024)).toBe("3.0 MB");
    expect(formatBytes(-1)).toBe("");
  });
});

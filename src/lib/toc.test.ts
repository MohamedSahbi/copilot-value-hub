import { describe, expect, it } from "vitest";
import { currentEntry, tocEntries } from "@/lib/toc";

describe("On this page", () => {
  it("lists visible h2 headings with an id, in order, once each", () => {
    // The panel's h2[id] headings as the browser returns them; one sits inside an sr-only block, one is listed twice.
    const h = (id: string, text: string, srOnly = false, tagName = "H2") => ({ id, tagName, textContent: text, closest: () => (srOnly ? {} : null) });
    const found = [h("a", "Value chain"), h("a1", "Seats", false, "H3"), h("hidden", "Hidden", true), h("b", " Per team "), h("a", "Value chain")];
    const panel = (list: unknown[]) => ({ querySelectorAll: () => list }) as unknown as ParentNode;
    expect(tocEntries(panel(found))).toEqual([{ id: "a", text: "Value chain" }, { id: "a1", text: "Seats", sub: true }, { id: "b", text: "Per team" }]);
    // A long page keeps its h2 headings only.
    const many = Array.from({ length: 6 }, (_, i) => [h(`s${i}`, `Section ${i}`), h(`s${i}c`, `Card ${i}`, false, "H3")]).flat();
    expect(tocEntries(panel(many)).map((e) => e.id)).toEqual(["s0", "s1", "s2", "s3", "s4", "s5"]);
    expect(tocEntries(null)).toEqual([]);
  });
  it("marks the last section scrolled past, or the first one at the top", () => {
    const entries = [{ id: "a", text: "A" }, { id: "b", text: "B" }, { id: "c", text: "C" }];
    expect(currentEntry(entries, (id) => ({ a: 200, b: 900, c: 1600 })[id])).toBe("a");
    expect(currentEntry(entries, (id) => ({ a: -500, b: 100, c: 700 })[id])).toBe("b");
    expect(currentEntry([], () => 0)).toBe("");
  });
});

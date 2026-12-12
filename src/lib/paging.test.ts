import { describe, expect, it } from "vitest";
import { pageOf, search } from "@/lib/paging";

const rows = Array.from({ length: 23 }, (_, i) => i + 1);

describe("pageOf", () => {
  it("shows 10 rows a page and says which", () => {
    expect(pageOf(rows, 0, 10)).toMatchObject({ rows: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], page: 0, pages: 3, from: 1, to: 10, total: 23 });
    expect(pageOf(rows, 2, 10)).toMatchObject({ rows: [21, 22, 23], from: 21, to: 23 });
    expect(pageOf(rows, 1, 20)).toMatchObject({ rows: [21, 22, 23], pages: 2 });
  });
  it("keeps the page inside the pages there are", () => {
    expect(pageOf(rows, 9, 10).page).toBe(2);
    expect(pageOf(rows, -1, 10).page).toBe(0);
    expect(pageOf([], 3, 10)).toMatchObject({ rows: [], page: 0, pages: 1, from: 0, to: 0, total: 0 });
  });
});

describe("search", () => {
  const people = [{ name: "Tomáš Brož", team: "Customer Portal" }, { name: "Anna Krejčí", team: "Fleet Insights" }, { name: "Jonas", team: "Fleet Insights" }];
  const text = (p: (typeof people)[number]) => [p.name, p.team];
  it("matches every word, ignoring capitals and accents", () => {
    expect(search(people, "tomas", text).map((p) => p.name)).toEqual(["Tomáš Brož"]);
    expect(search(people, "fleet ANNA", text).map((p) => p.name)).toEqual(["Anna Krejčí"]);
    expect(search(people, "fleet", text)).toHaveLength(2);
  });
  it("returns every row for an empty search, and none when nothing matches", () => {
    expect(search(people, "  ", text)).toHaveLength(3);
    expect(search(people, "zzz", text)).toEqual([]);
  });
});

import { describe, expect, it } from "vitest";
import { csvCell, parseCsv, toCsv, uncsvCell } from "@/lib/csv";

describe("csvCell", () => {
  it("neutralises cells a spreadsheet would run as a formula (ADR-0028)", () => {
    for (const s of ["=1+1", "+cmd", "-2", "@SUM(A1)", "\tx", "\rx"]) expect(csvCell(s).replace(/^"/, "")).toMatch(/^'/);
  });
  it("quotes commas, quotes and line breaks", () => {
    expect(csvCell('a,"b"')).toBe('"a,""b"""');
    expect(csvCell("a\nb")).toBe('"a\nb"');
  });
  it("writes empty text for null and undefined", () => {
    expect(csvCell(null)).toBe("");
    expect(csvCell(undefined)).toBe("");
  });
});

describe("toCsv and parseCsv", () => {
  it("round-trips rows with awkward text", () => {
    const rows = [{ name: "Ana, \"the\" dev", note: "line1\nline2" }, { name: "Bo", extra: "x" }];
    expect(parseCsv(toCsv(rows))).toEqual([
      { name: 'Ana, "the" dev', note: "line1\nline2", extra: "" },
      { name: "Bo", note: "", extra: "x" },
    ]);
  });
  it("ignores a byte order mark, CRLF and blank lines", () => {
    expect(parseCsv("\uFEFFa,b\r\n1,2\r\n\r\n")).toEqual([{ a: "1", b: "2" }]);
  });
  it("returns nothing for empty input", () => {
    expect(parseCsv("")).toEqual([]);
    expect(parseCsv(" \n ")).toEqual([]);
  });
});

describe("formula guard round-trip", () => {
  it("reads back cells the guard changed exactly as they were written", () => {
    const rows = [{ a: "-2", b: "=1+1", c: "+cmd", d: "@SUM(A1)", e: "\tx" }];
    expect(parseCsv(toCsv(rows))).toEqual(rows);
  });
  it("keeps an apostrophe that is not the guard", () => {
    expect(uncsvCell("'quoted'")).toBe("'quoted'");
    expect(uncsvCell("it's")).toBe("it's");
    expect(parseCsv("a\n'hello")).toEqual([{ a: "'hello" }]);
  });
});

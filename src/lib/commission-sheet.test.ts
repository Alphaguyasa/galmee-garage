import { describe, expect, it } from "vitest";
import { addisDayRange, buildCommissionSheet, parseShare, type LabourLine } from "./commission-sheet";

const line = (id: string, mechanicId: string | null, jobId: string, amount: number, createdAt: string): LabourLine => ({
  id, createdAt, description: `work ${id}`, amount, mechanicId, mechanicName: mechanicId ? `Mech ${mechanicId}` : null, jobId, jobNo: 100, plate: "AA 3-B12345",
});
const lines = [
  line("a", "m1", "j1", 400, "2026-12-03T08:00:00Z"),
  line("b", "m2", "j2", 1500, "2026-12-02T08:00:00Z"),
  line("c", "m1", "j1", 250.5, "2026-12-01T08:00:00Z"),
  line("d", null, "j3", 300, "2026-12-04T08:00:00Z"),
  line("e", "m1", "j4", 600, "2026-12-05T08:00:00Z"),
];

describe("buildCommissionSheet", () => {
  it("groups per mechanic, biggest labour first, unassigned lines last", () => {
    const sheet = buildCommissionSheet(lines, 30);
    expect(sheet.map((s) => s.mechanicId)).toEqual(["m2", "m1", null]);
    expect(sheet[1]).toMatchObject({ name: "Mech m1", jobs: 2, labour: 1250.5, pay: 375.15 });
    expect(sheet[1].lines.map((l) => l.id)).toEqual(["c", "a", "e"]);
  });
  it("no rate entered: labour only, no pay", () => {
    expect(buildCommissionSheet(lines, null).every((s) => s.pay === null)).toBe(true);
  });
  it("lines with no mechanic never earn a share", () => {
    expect(buildCommissionSheet(lines, 50).at(-1)).toMatchObject({ mechanicId: null, labour: 300, pay: null });
  });
  it("an empty period is an empty sheet", () => {
    expect(buildCommissionSheet([], 30)).toEqual([]);
  });
});

describe("parseShare", () => {
  it("accepts 0 to 100 with up to two decimals, comma or dot", () => {
    expect(parseShare("30")).toBe(30);
    expect(parseShare(" 12,5 ")).toBe(12.5);
    expect(parseShare("0")).toBe(0);
    expect(parseShare("100")).toBe(100);
  });
  it("refuses empty, negative, over 100 and junk", () => {
    for (const v of ["", undefined, null, "-5", "101", "abc", "30%", "1e2"]) expect(parseShare(v)).toBeNull();
  });
});

describe("addisDayRange", () => {
  it("covers whole Addis Ababa days", () => {
    expect(addisDayRange("2026-12-01", "2026-12-14")).toEqual({ fromTs: "2026-11-30T21:00:00.000Z", toTs: "2026-12-14T21:00:00.000Z" });
  });
});

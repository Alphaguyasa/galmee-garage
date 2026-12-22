import { describe, expect, it } from "vitest";
import { byOwner, importPhone, MAX_CAR_ROWS, planVehicleImport, vehicleImportTemplate } from "./vehicle-import";

const plan = (csv: string, known: string[] = []) => planVehicleImport(csv, known, 2026);

describe("importPhone", () => {
  it("puts back what Excel drops", () => {
    expect(importPhone("911234567")).toBe("0911234567");
    expect(importPhone("251911234567")).toBe("+251911234567");
    expect(importPhone("0911 234-567")).toBe("0911234567");
    expect(importPhone("+251 911 234 567")).toBe("+251911234567");
    expect(importPhone(" ")).toBe("");
  });
  it("refuses what is not an Ethiopian number", () => {
    for (const bad of ["12345", "09112345678", "9.11E+08", "abc", "+254711234567"]) expect(importPhone(bad)).toBeNull();
  });
});

describe("planVehicleImport", () => {
  it("reads a header in any order and any of the three languages", () => {
    const want = [{ line: 2, plate: "3-AA 123", owner: "Sara Ali", phone: "0911234567", make: null, model: "Vitz", year: 2008, color: null }];
    expect(plan("Phone,Owner,Plate,Model,Year\n911234567,Sara Ali,3-aa 123,Vitz,2008\n").rows).toEqual(want);
    expect(plan("ስልክ,ባለቤት,ሰሌዳ,ሞዴል,ዓመት\n911234567,Sara Ali,3-aa 123,Vitz,2008\n").rows).toEqual(want);
    expect(plan("bilbila;maamila;gabatee;moodeela;waggaa\n911234567;Sara Ali;3-aa 123;Vitz;2008\n").rows).toEqual(want);
  });
  it("reads the fixed order without a header", () => {
    expect(plan("3-AA 123,Sara Ali,,Toyota,Vitz,,Red\n").rows).toEqual([
      { line: 1, plate: "3-AA 123", owner: "Sara Ali", phone: null, make: "Toyota", model: "Vitz", year: null, color: "Red" },
    ]);
  });
  it("skips plates already known or repeated, however they are written", () => {
    const p = plan("plate,owner\n3-AA 123,Sara\n3AA123,Sara\n3 AA-999,Musa\n", ["3aa 999"]);
    expect(p.rows.map((r) => r.line)).toEqual([2]);
    expect(p.problems).toEqual([{ line: 3, problem: "duplicateInFile" }, { line: 4, problem: "alreadyACar" }]);
  });
  it("names the first thing wrong with a line", () => {
    const p = plan(["plate,owner,phone,year", "-,Sara,,", "A1,S,,", "A2,Sara,123,", "A3,Sara,,12", "A4,Sara,,2030", `${"9".repeat(21)},Sara,,`].join("\n"));
    expect(p.problems.map((x) => x.problem)).toEqual(["plate", "owner", "phone", "year", "year", "plate"]);
    expect(p.rows).toEqual([]);
  });
  it("stops at the most cars one file may add", () => {
    const p = plan(Array.from({ length: MAX_CAR_ROWS + 1 }, (_, i) => `P${i},Owner ${i}`).join("\n"));
    expect(p.rows).toHaveLength(MAX_CAR_ROWS);
    expect(p.tooMany).toBe(true);
  });
  it.each(["am", "om", "en"] as const)("reads its own %s sample file", (l) => {
    const p = plan(vehicleImportTemplate(l));
    expect(p.problems).toEqual([]);
    expect(p.rows).toMatchObject([{ plate: "3-AA 12345", phone: "0911000000", make: "Toyota", year: 2012, color: "White" }]);
  });
});

describe("byOwner", () => {
  it("keeps one owner's cars in one group and cars without a phone apart", () => {
    const { rows } = plan("plate,owner,phone\nA1,Sara,0911234567\nA2,Musa,\nA3,Sara,911234567\nA4,Musa,\n");
    expect(byOwner(rows).map((g) => g.map((r) => r.plate))).toEqual([["A1", "A3"], ["A2"], ["A4"]]);
  });
});

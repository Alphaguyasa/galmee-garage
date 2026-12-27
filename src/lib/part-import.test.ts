import { describe, expect, it } from "vitest";
import { MAX_IMPORT_ROWS, parseAmount, parseCsv, partImportTemplate, planPartImport } from "./part-import";

describe("parseCsv", () => {
  it("reads quotes, semicolons, a BOM and Windows line ends", () => {
    expect(parseCsv('﻿name;price\r\n"Oil filter, Toyota";"1,250"\r\n\r\n')).toEqual([
      ["name", "price"],
      ["Oil filter, Toyota", "1,250"],
    ]);
  });
});

describe("parseAmount", () => {
  it("reads spreadsheet money and quantities", () => {
    expect(parseAmount("1,250.50", null)).toBe(1250.5);
    expect(parseAmount(" 850 ብር", null)).toBe(850);
    expect(parseAmount("Br 90", null)).toBe(90);
    expect(parseAmount("12 000", null)).toBe(12000);
    expect(parseAmount("", 0)).toBe(0);
    expect(parseAmount("", null)).toBeNull();
  });

  it("refuses negatives, words and formulas", () => {
    expect(parseAmount("-5", 0)).toBeNull();
    expect(parseAmount("abc", 0)).toBeNull();
    expect(parseAmount("=1+1", 0)).toBeNull();
    expect(parseAmount("1.2.3", 0)).toBeNull();
  });
});

describe("planPartImport", () => {
  it("uses an English header in any order, with optional columns missing", () => {
    const plan = planPartImport("Price,Name,Code,Stock\n450,Brake pad,BP-1,8\n90,Spark plug,,\n", []);
    expect(plan.rows).toEqual([
      { line: 2, name: "Brake pad", sku: "BP-1", unit: null, price: 450, cost: 0, reorder: 0, openingQty: 8 },
      { line: 3, name: "Spark plug", sku: null, unit: null, price: 90, cost: 0, reorder: 0, openingQty: null },
    ]);
    expect(plan.columns.unit).toBe(-1);
  });

  it("reads Amharic and Afaan Oromo headers", () => {
    const am = planPartImport("ስም,ዋጋ,የገዙበት ዋጋ,ብዛት,መለኪያ\nየዘይት ማጣሪያ,350,280,12,ፍሬ\n", []);
    expect(am.rows[0]).toMatchObject({ name: "የዘይት ማጣሪያ", price: 350, cost: 280, openingQty: 12, unit: "ፍሬ" });
    const om = planPartImport("maqaa,gatii,baay'ina\nFiltara zayitaa,350,4\n", []);
    expect(om.rows[0]).toMatchObject({ name: "Filtara zayitaa", price: 350, openingQty: 4 });
  });

  it("without a header reads the add-part form's order", () => {
    expect(planPartImport("Fan belt  , FB-2 , pcs , 300 , 220 , 2 , 5", []).rows).toEqual([
      { line: 1, name: "Fan belt", sku: "FB-2", unit: "pcs", price: 300, cost: 220, reorder: 2, openingQty: 5 },
    ]);
  });

  it("skips bad rows with the reason and the line", () => {
    const plan = planPartImport(
      "name,price,cost,reorder,qty,unit\nA,10,,,,\nBolt,,,,,\nNut,5,x,,,\nWasher,5,1,-1,,\nGasket,5,1,1,lots,\nHose,5,1,1,1,very long unit\n",
      [],
    );
    expect(plan.rows).toEqual([]);
    expect(plan.problems).toEqual([
      { line: 2, problem: "name" },
      { line: 3, problem: "price" },
      { line: 4, problem: "cost" },
      { line: 5, problem: "reorder" },
      { line: 6, problem: "qty" },
      { line: 7, problem: "unit" },
    ]);
  });

  it("skips parts already in the list (by code or name) and repeats in the file", () => {
    const known = [{ name: "Oil Filter", sku: "OF-1" }, { name: "Air filter", sku: null }];
    const plan = planPartImport(
      "name,code,price\noil  filter,X-9,10\nNew filter,of-1,10\nAIR FILTER,,10\nClutch plate,CP-1,10\nClutch disc,cp-1,10\nclutch plate,,10\n",
      known,
    );
    expect(plan.rows.map((r) => r.name)).toEqual(["Clutch plate"]);
    expect(plan.problems).toEqual([
      { line: 2, problem: "alreadyAPart" },
      { line: 3, problem: "alreadyAPart" },
      { line: 4, problem: "alreadyAPart" },
      { line: 6, problem: "duplicateInFile" },
      { line: 7, problem: "duplicateInFile" },
    ]);
  });

  it("a header without a price column is read as data, not as names", () => {
    const plan = planPartImport("name,code\nBrake pad,BP-1\n", []);
    expect(plan.rows).toEqual([]);
    expect(plan.problems.map((p) => p.problem)).toEqual(["price", "price"]);
  });

  it("stops at the row limit and says so", () => {
    const lines = Array.from({ length: MAX_IMPORT_ROWS + 5 }, (_, i) => `Part ${i},${i + 1}`);
    const plan = planPartImport(`name,price\n${lines.join("\n")}`, []);
    expect(plan.rows).toHaveLength(MAX_IMPORT_ROWS);
    expect(plan.tooMany).toBe(true);
  });
});

describe("partImportTemplate", () => {
  it.each(["am", "om", "en"] as const)("the %s sample file reads back as one part with every column found", (locale) => {
    const plan = planPartImport(partImportTemplate(locale, "pcs"), []);
    expect(plan.problems).toEqual([]);
    expect(Object.values(plan.columns).every((c) => c >= 0)).toBe(true);
    expect(plan.rows).toEqual([
      { line: 2, name: "Oil filter", sku: "OF-1", unit: "pcs", price: 350, cost: 280, reorder: 5, openingQty: 12 },
    ]);
  });
});

it("reads a sheet with decimal commas", () => {
  expect([parseAmount("45,5", null), parseAmount("Br 45,50", null), parseAmount("1,250", null), parseAmount("1,2500", null)]).toEqual([45.5, 45.5, 1250, null]);
});

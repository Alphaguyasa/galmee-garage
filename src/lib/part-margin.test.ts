import { describe, expect, it } from "vitest";
import { lineMargin, partsMargin } from "./part-margin";

describe("lineMargin", () => {
  it("flags a part sold below its cost", () => {
    expect(lineMargin(2, 300, 350)).toEqual({ amount: -100, share: -50 / 300, level: "loss" });
  });
  it("flags a thin margin under 10% of the price", () => {
    expect(lineMargin(1, 1000, 950).level).toBe("thin");
    expect(lineMargin(1, 1000, 900).level).toBe("ok");
  });
  it("says unknown when no cost is recorded, and handles a free part", () => {
    expect(lineMargin(1, 500, 0)).toEqual({ amount: 0, share: null, level: "unknown" });
    expect(lineMargin(1, 0, 100)).toMatchObject({ amount: -100, share: null, level: "loss" });
  });
});

describe("partsMargin", () => {
  it("adds up the lines with a cost and counts the ones to look at", () => {
    const m = partsMargin([
      { qty: 1, unitPrice: 1450, unitCost: 940 },
      { qty: 2, unitPrice: 300, unitCost: 350 },
      { qty: 1, unitPrice: 800, unitCost: 0 },
    ]);
    expect(m).toEqual({ amount: 410, share: 410 / 2050, flagged: 1, unknown: 1 });
  });
  it("no lines: nothing to show", () => {
    expect(partsMargin([])).toEqual({ amount: 0, share: null, flagged: 0, unknown: 0 });
  });
});

import { describe, expect, it } from "vitest";
import { searchParts } from "./part-search";

const parts = [
  { id: "1", name: "Brake pads front Vitz", sku: "BP-10", onHand: 0 },
  { id: "2", name: "Brake pads rear Vitz", sku: "BP-11", onHand: 4 },
  { id: "3", name: "የፍሬን ሸራ", sku: null, onHand: 2 },
];
const ids = (typed: string) => searchParts(parts, typed).map((p) => p.id);

describe("finding a part on the job card", () => {
  it("lists everything before anything is typed, stock first", () => expect(ids("  ")).toEqual(["2", "3", "1"]));
  it("needs every word, in any order and case", () => {
    expect(ids("vitz BRAKE")).toEqual(["2", "1"]);
    expect(ids("front  pads")).toEqual(["1"]);
    expect(ids("clutch")).toEqual([]);
  });
  it("finds by code and in Amharic", () => {
    expect(ids("bp-11")).toEqual(["2"]);
    expect(ids("ፍሬን")).toEqual(["3"]);
  });
});

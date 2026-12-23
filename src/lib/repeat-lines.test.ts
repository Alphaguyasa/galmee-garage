import { describe, expect, it } from "vitest";
import { canRepeat, repeatLines } from "./repeat-lines";

const none = { parts: [], labour: [] };
const stock = [
  { id: "oil", price: 450, onHand: 10 },
  { id: "filter", price: 300, onHand: 1 },
];

describe("lines of the last visit, offered again", () => {
  it("offers parts at today's price and labour as it was charged", () => {
    const earlier = { parts: [{ id: "1", itemId: "oil", name: "Oil", qty: 4 }], labour: [{ id: "l1", description: "Oil change", amount: 400 }] };
    expect(repeatLines(earlier, none, stock)).toEqual([
      { id: "oil", kind: "part", label: "Oil", qty: 4, amount: 1800, stock: "ok", onHand: 10 },
      { id: "l1", kind: "labour", label: "Oil change", amount: 400 },
    ]);
  });

  it("adds up the same part put on twice", () => {
    const earlier = { parts: [{ id: "1", itemId: "oil", name: "Oil", qty: 0.1 }, { id: "2", itemId: "oil", name: "Oil", qty: 0.2 }], labour: [] };
    expect(repeatLines(earlier, none, stock)).toMatchObject([{ id: "oil", qty: 0.3, amount: 135 }]);
  });

  it("leaves out what is on the job already", () => {
    const earlier = {
      parts: [{ id: "1", itemId: "oil", name: "Oil", qty: 4 }, { id: "2", itemId: "filter", name: "Filter", qty: 1 }],
      labour: [{ id: "l1", description: "Oil change", amount: 400 }],
    };
    const now = { parts: [{ id: "9", itemId: "oil", name: "Oil", qty: 1 }], labour: [{ id: "l9", description: " oil  Change", amount: 500 }] };
    expect(repeatLines(earlier, now, stock).map((l) => l.id)).toEqual(["filter"]);
  });

  it("does not offer a part that is short or gone from the list", () => {
    const earlier = { parts: [{ id: "1", itemId: "filter", name: "Filter", qty: 2 }, { id: "2", itemId: "old", name: "Old part", qty: 1 }], labour: [] };
    const lines = repeatLines(earlier, none, stock);
    expect(lines).toMatchObject([{ stock: "short", onHand: 1 }, { stock: "gone", onHand: 0 }]);
    expect(lines.some(canRepeat)).toBe(false);
  });
});

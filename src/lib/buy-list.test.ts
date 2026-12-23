import { describe, expect, it } from "vitest";
import { buyListText, MAX_BUY_LINES, orderQty } from "./buy-list";

describe("orderQty", () => {
  it("fills up to twice the reorder level", () => {
    expect(orderQty({ onHand: 2, reorderLevel: 4 })).toBe(6);
    expect(orderQty({ onHand: 0, reorderLevel: 0 })).toBe(1);
  });
  it("covers a month of jobs when the part goes fast, in whole pieces", () => {
    expect(orderQty({ onHand: 5, reorderLevel: 4 }, 0.55)).toBe(12);
    expect(orderQty({ onHand: 0.1, reorderLevel: 0.2 })).toBe(1);
  });
  it("never asks for none", () => expect(orderQty({ onHand: 20, reorderLevel: 4 }, 0.1)).toBe(1));
});

describe("buyListText", () => {
  const words = { heading: "Garage A needs:", closing: "What is the price?", more: (n: number) => `and ${n} more` };
  const part = { name: "Brake  pads", sku: "BP-1", unit: "pc", onHand: 1, reorderLevel: 2 };
  it("numbers the parts with code and quantity, and leaves stock and prices out", () => {
    expect(buyListText([part, { ...part, name: "Oil", sku: null, unit: "L", perDay: 1 }], words)).toBe(
      "Garage A needs:\n1. Brake pads (BP-1): 3 pc\n2. Oil: 29 L\nWhat is the price?",
    );
  });
  it("cuts a very long list and says so", () => {
    const text = buyListText(Array.from({ length: MAX_BUY_LINES + 3 }, () => part), words).split("\n");
    expect(text).toHaveLength(MAX_BUY_LINES + 3);
    expect(text.at(-2)).toBe("and 3 more");
  });
});

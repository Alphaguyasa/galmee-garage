import { describe, expect, it } from "vitest";
import { commonLabour, matchLabour } from "./common-labour";

describe("commonLabour", () => {
  const lines = [
    { description: "Oil change", amount: 350 }, // newest: the price to suggest
    { description: "Brake service", amount: 600 },
    { description: "oil  change", amount: 300 },
    { description: "Oil change", amount: 300 },
    { description: "Brake service", amount: 550 },
    { description: "Weld exhaust", amount: 400 }, // once only
    { description: "  ", amount: 100 },
    { description: "Wash", amount: 0 },
  ];

  it("keeps descriptions used twice or more, most used first, with the latest amount", () => {
    expect(commonLabour(lines)).toEqual([
      { description: "Oil change", amount: 350, uses: 3 },
      { description: "Brake service", amount: 600, uses: 2 },
    ]);
  });

  it("caps the list", () => {
    expect(commonLabour(lines, 1)).toHaveLength(1);
  });

  it("matches what was typed regardless of case and spacing", () => {
    const s = commonLabour(lines);
    expect(matchLabour(" OIL   change ", s)?.amount).toBe(350);
    expect(matchLabour("Oil", s)).toBeNull();
    expect(matchLabour("", s)).toBeNull();
  });
});

import { describe, expect, it } from "vitest";
import { todaySummary } from "./today-summary";

describe("todaySummary", () => {
  it("adds up today's hand-overs, work and money collected", () => {
    const s = todaySummary([{ jobsDelivered: 3, parts: 1200.5, labour: 900, collected: 1750.25 }], []);
    expect(s).toEqual({ handedOver: 3, work: 2100.5, collected: 1750.25, readyUnpaid: { count: 0, balance: 0 } });
  });

  it("counts only ready cars that still owe money", () => {
    const s = todaySummary([], [
      { status: "ready", balance: 800 },
      { status: "ready", balance: 0 },
      { status: "in_progress", balance: 500 },
      { status: "ready", balance: 450.5 },
    ]);
    expect(s.readyUnpaid).toEqual({ count: 2, balance: 1250.5 });
    expect(s.handedOver).toBe(0);
    expect(s.collected).toBe(0);
  });

  it("a quiet day is all zeros", () => {
    expect(todaySummary([], [])).toEqual({ handedOver: 0, work: 0, collected: 0, readyUnpaid: { count: 0, balance: 0 } });
  });
});

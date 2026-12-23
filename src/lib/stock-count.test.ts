import { describe, expect, it } from "vitest";
import { planCount } from "./stock-count";

const two = [{ id: "old", qty: 3 }, { id: "new", qty: 5 }];

describe("planCount", () => {
  it("does nothing when the count agrees", () => expect(planCount(two, 8)).toEqual({ set: [], receive: 0 }));
  it("takes missing pieces off the oldest delivery first", () => {
    expect(planCount(two, 6)).toEqual({ set: [{ batch: "old", qty: 1 }], receive: 0 });
    expect(planCount(two, 4)).toEqual({ set: [{ batch: "old", qty: 0 }, { batch: "new", qty: 4 }], receive: 0 });
    expect(planCount(two, 0).set.map((s) => s.qty)).toEqual([0, 0]);
  });
  it("passes over deliveries that are used up", () => {
    expect(planCount([{ id: "gone", qty: 0 }, ...two], 7).set).toEqual([{ batch: "old", qty: 2 }]);
  });
  it("adds found pieces to the newest delivery, or as a new one", () => {
    expect(planCount(two, 10)).toEqual({ set: [{ batch: "new", qty: 7 }], receive: 0 });
    expect(planCount([], 2)).toEqual({ set: [], receive: 2 });
  });
  it("keeps litres and metres exact", () => {
    expect(planCount([{ id: "a", qty: 0.3 }], 0.1)).toEqual({ set: [{ batch: "a", qty: 0.1 }], receive: 0 });
  });
});

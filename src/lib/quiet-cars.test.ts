import { describe, expect, it } from "vitest";
import { quietCars, type VisitRow } from "./quiet-cars";

const now = new Date("2026-12-22T09:00:00Z");
const ago = (d: number) => new Date(now.getTime() - d * 86_400_000).toISOString();
const visit = (vehicleId: string, d: number, total = 1000, status = "delivered"): VisitRow => ({
  vehicleId, status, openedAt: ago(d + 1), deliveredAt: status === "delivered" ? ago(d) : null, total,
});
const ids = (rows: VisitRow[]) => quietCars(rows, now).map((c) => c.vehicleId);

describe("quietCars", () => {
  it("a car without a rhythm is quiet after half a year, and gone after two years", () => {
    expect(ids([visit("a", 179)])).toEqual([]);
    expect(ids([visit("a", 180)])).toEqual(["a"]);
    expect(ids([visit("a", 731)])).toEqual([]);
  });

  it("a car with a rhythm is quiet after twice its usual gap, never before 90 days", () => {
    const monthly = (last: number) => [visit("m", last), visit("m", last + 30), visit("m", last + 60)];
    expect(ids(monthly(89))).toEqual([]);
    expect(quietCars(monthly(95), now)).toEqual([expect.objectContaining({ vehicleId: "m", usualDays: 30, visits: 3, spent: 3000, daysAgo: 95 })]);
    // Comes twice a year: 200 days is nothing special for this one.
    expect(ids([visit("y", 200), visit("y", 380), visit("y", 560)])).toEqual([]);
  });

  it("two jobs in two weeks are one visit, not a rhythm", () => {
    expect(ids([visit("a", 100), visit("a", 105), visit("a", 110)])).toEqual([]);
  });

  it("leaves out a car that is in the garage now and ignores cancelled jobs", () => {
    expect(ids([visit("a", 300), visit("a", 1, 0, "in_progress")])).toEqual([]);
    expect(ids([visit("a", 300), visit("a", 1, 0, "cancelled")])).toEqual(["a"]);
    expect(ids([visit("a", 300, 0, "cancelled")])).toEqual([]);
  });

  it("the ones who spent most come first", () => {
    expect(ids([visit("small", 200, 500), visit("big", 300, 9000)])).toEqual(["big", "small"]);
  });
});

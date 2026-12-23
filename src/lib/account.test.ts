import { describe, expect, it } from "vitest";
import { accountLines, accountPeriod } from "./account";

const day = (at: string) => at.slice(0, 10);
const job = (id: string, jobNo: number, total: number, deliveredAt: string, plate = "3-11111") => ({ id, jobNo, plate, car: "Toyota", total, deliveredAt });
const lines = accountLines(
  [job("a", 1, 3000, "2026-11-10T08:00:00Z"), job("b", 2, 4500.5, "2026-12-02T08:00:00Z", "3-22222"), job("c", 3, 1000, "2026-12-20T08:00:00Z")],
  [
    { id: "p1", jobId: "a", amount: 1000, method: "cash", at: "2026-11-08T08:00:00Z" },
    { id: "p2", jobId: "a", amount: 2000, method: "bank", at: "2026-12-05T08:00:00Z" },
    { id: "p3", jobId: "b", amount: 500, method: "cash", at: "2026-12-06T08:00:00Z" },
    { id: "p4", jobId: "b", amount: -500, method: "cash", at: "2026-12-07T08:00:00Z" },
    { id: "px", jobId: "still-in-the-yard", amount: 700, method: "cash", at: "2026-12-07T08:00:00Z" },
  ],
);

describe("accountLines", () => {
  it("puts money paid before the hand-over right after the bill", () => {
    expect(lines.slice(0, 2).map((l) => [l.id, l.at, l.balanceAfter])).toEqual([["a", "2026-11-10T08:00:00Z", 3000], ["p1", "2026-11-10T08:00:00Z", 2000]]);
  });
  it("leaves out a car that is still in the yard, and undoes a payment taken back", () => {
    expect(lines.map((l) => l.id)).toEqual(["a", "p1", "b", "p2", "p3", "p4", "c"]);
    expect(lines.at(-1)?.balanceAfter).toBe(5500.5);
  });
});

describe("accountPeriod", () => {
  it("starts from what was owed before and adds up what is inside", () => {
    const p = accountPeriod(lines, "2026-12-01", "2026-12-10", day);
    expect(p).toMatchObject({ opening: 2000, cars: 1, charged: 4500.5, paid: 2000, closing: 4500.5 });
    expect(p.lines).toHaveLength(4);
  });
  it("takes everything without dates, and nothing in an empty period", () => {
    expect(accountPeriod(lines, "", "", day)).toMatchObject({ opening: 0, cars: 2, charged: 8500.5, paid: 3000, closing: 5500.5 });
    expect(accountPeriod(lines, "2027-01-01", "", day)).toMatchObject({ opening: 5500.5, charged: 0, paid: 0, closing: 5500.5, lines: [] });
  });
});

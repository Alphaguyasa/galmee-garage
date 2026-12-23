import { describe, expect, it } from "vitest";
import { owedByCustomer } from "./owed-by-customer";

const job = (id: string, plate: string, balance: number, deliveredAt: string | null) => ({ balance, deliveredAt, openedAt: "2026-12-01T08:00:00Z", vehicle: { plate }, customer: { id, name: `C ${id}`, phone: null } });

describe("what each customer owes together", () => {
  it("adds up a customer's jobs and names each car once", () => {
    const list = owedByCustomer([job("a", "AA 1", 100.1, "2026-12-10T08:00:00Z"), job("a", "AA 1", 0.2, "2026-12-05T08:00:00Z"), job("a", "AA 2", 50, null), job("b", "AA 3", 10, "2026-11-01T08:00:00Z"), job("c", "AA 4", 0, "2026-10-01T08:00:00Z")]);
    expect(list.map((c) => [c.id, c.amount, c.plates, c.since.slice(0, 10)])).toEqual([["b", 10, ["AA 3"], "2026-11-01"], ["a", 150.3, ["AA 1", "AA 2"], "2026-12-01"]]);
  });
});

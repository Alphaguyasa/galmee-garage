import { describe, expect, it } from "vitest";
import { customerStats } from "./customer-stats";

describe("customerStats", () => {
  it("counts handed-over jobs, adds their totals and finds the first and last visit", () => {
    expect(
      customerStats([
        { total: 1200.1, deliveredAt: "2026-10-05T10:00:00Z" },
        { total: 300.2, deliveredAt: "2026-03-01T10:00:00Z" },
        { total: 999, deliveredAt: null },
        { total: 50, deliveredAt: "2026-12-01T10:00:00Z" },
      ]),
    ).toEqual({ jobs: 3, billed: 1550.3, firstAt: "2026-03-01T10:00:00Z", lastAt: "2026-12-01T10:00:00Z" });
  });
  it("is empty for a new customer", () => {
    expect(customerStats([])).toEqual({ jobs: 0, billed: 0, firstAt: null, lastAt: null });
  });
});

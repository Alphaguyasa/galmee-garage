import { describe, expect, it } from "vitest";
import { agingBucket, agingSummary, owedDays } from "./debt-aging";

const now = new Date("2026-12-14T09:00:00Z");
const job = (balance: number, openedAt: string, readyAt: string | null = null, deliveredAt: string | null = null) => ({ balance, openedAt, readyAt, deliveredAt });

describe("owedDays", () => {
  it("counts from hand-over, else ready, else opened", () => {
    expect(owedDays(job(100, "2026-10-01T09:00:00Z", "2026-11-01T09:00:00Z", "2026-12-04T09:00:00Z"), now)).toBe(10);
    expect(owedDays(job(100, "2026-10-01T09:00:00Z", "2026-11-14T09:00:00Z"), now)).toBe(30);
    expect(owedDays(job(100, "2026-12-13T10:00:00Z"), now)).toBe(0);
  });
  it("never negative, and a bad date counts as today", () => {
    expect(owedDays(job(100, "2026-12-15T09:00:00Z"), now)).toBe(0);
    expect(owedDays(job(100, "not a date"), now)).toBe(0);
  });
});

describe("agingBucket", () => {
  it("edges", () => {
    expect([0, 30, 31, 60, 61, 90, 91, 400].map(agingBucket)).toEqual(["0_30", "0_30", "31_60", "31_60", "61_90", "61_90", "over_90", "over_90"]);
  });
});

describe("agingSummary", () => {
  const jobs = [
    job(500, "2026-12-01T09:00:00Z", null, "2026-12-10T09:00:00Z"),
    job(1200.5, "2026-09-01T09:00:00Z", null, "2026-09-05T09:00:00Z"),
    job(300, "2026-10-20T09:00:00Z", "2026-10-25T09:00:00Z"),
    job(0, "2026-01-01T09:00:00Z", null, "2026-01-02T09:00:00Z"),
  ];
  const s = agingSummary(jobs, now);
  it("oldest debt first, paid jobs left out", () => {
    expect(s.rows.map((r) => r.days)).toEqual([100, 50, 4]);
  });
  it("buckets and total", () => {
    expect(s.buckets).toEqual({
      "0_30": { count: 1, amount: 500 },
      "31_60": { count: 1, amount: 300 },
      "61_90": { count: 0, amount: 0 },
      over_90: { count: 1, amount: 1200.5 },
    });
    expect(s.total).toBe(2000.5);
  });
});

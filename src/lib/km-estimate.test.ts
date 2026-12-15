import { describe, expect, it } from "vitest";
import { estimateKm, monthsUntilKm } from "./km-estimate";

describe("estimateKm", () => {
  it("averages km per month between the first and last reading and projects to today", () => {
    const e = estimateKm(
      [
        { at: "2026-06-01T08:00:00Z", km: 100_000 },
        { at: "2026-09-01T08:00:00Z", km: 103_100 }, // 92 days, 3,100 km
      ],
      "2026-10-02T08:00:00Z", // 31 days later
    );
    expect(e).not.toBeNull();
    expect(e?.kmPerMonth).toBe(1030); // 3100 / 92 * 30.44 = 1025.7
    expect(e?.kmNow).toBe(104_100); // 103,100 + 33.7 * 31 = 104,144
    expect(e?.lastKm).toBe(103_100);
  });

  it("needs two readings at least 30 days apart that go up", () => {
    expect(estimateKm([{ at: "2026-06-01", km: 1000 }], "2026-07-01")).toBeNull();
    expect(estimateKm([{ at: "2026-06-01", km: 1000 }, { at: "2026-06-20", km: 2000 }], "2026-07-01")).toBeNull();
    expect(estimateKm([{ at: "2026-06-01", km: 1000 }, { at: "2026-08-01", km: 1000 }], "2026-09-01")).toBeNull();
  });

  it("skips missing, zero and lower readings, in any order", () => {
    const e = estimateKm(
      [
        { at: "2026-09-01", km: 106_000 },
        { at: "2026-07-01", km: 5 }, // typo, lower than the first
        { at: "2026-06-01", km: 100_000 },
        { at: "2026-08-01", km: null },
        { at: "2026-08-15", km: 0 },
      ],
      "2026-09-01",
    );
    expect(e?.lastKm).toBe(106_000);
    expect(e?.kmNow).toBe(106_000);
    expect(e?.kmPerMonth).toBe(1990); // 6000 / 92 * 30.44
  });

  it("never projects backwards when the reading is newer than now", () => {
    const e = estimateKm([{ at: "2026-01-01", km: 50_000 }, { at: "2026-03-01", km: 52_000 }], "2026-02-01");
    expect(e?.kmNow).toBe(52_000);
  });
});

describe("monthsUntilKm", () => {
  it("rounds up to whole months, 0 once the km is reached", () => {
    expect(monthsUntilKm(110_000, { kmNow: 104_000, kmPerMonth: 1000 })).toBe(6);
    expect(monthsUntilKm(104_400, { kmNow: 104_000, kmPerMonth: 1000 })).toBe(1);
    expect(monthsUntilKm(100_000, { kmNow: 104_000, kmPerMonth: 1000 })).toBe(0);
  });
});

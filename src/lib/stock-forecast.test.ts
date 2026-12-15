import { describe, expect, it } from "vitest";
import { ewmaPerDay, forecastStockOut, weekdayFactors } from "./stock-forecast";

const day = (base: string, n: number) => {
  const d = new Date(`${base}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};
/** `days` days of history before `today`, quantity per day from `qtyFor(dayString)`. */
function history(today: string, days: number, qtyFor: (d: string) => number) {
  const m = new Map<string, number>();
  for (let i = 1; i <= days; i++) {
    const d = day(today, -i);
    const q = qtyFor(d);
    if (q > 0) m.set(d, q);
  }
  return m;
}
const weekday = (d: string) => new Date(`${d}T00:00:00Z`).getUTCDay();
// 2026-12-14 is a Monday
const TODAY = "2026-12-14";

describe("forecastStockOut", () => {
  it("flat demand: 20 on hand at 5 a day runs out on the 4th day from today", () => {
    const f = forecastStockOut({ sold: history(TODAY, 90, () => 5), onHand: 20, today: TODAY })!;
    expect(f.perDay).toBeCloseTo(5, 2);
    expect(f.days).toBe(3); // today, Tue, Wed, Thu: the 4th day finishes it
    expect(f.date).toBe("2026-12-17");
    expect(f.peak).toBeNull();
  });

  it("a Friday-heavy shop sees the stock-out day move earlier when Friday is coming", () => {
    // average week the same as flat-ish, but Fridays sell 4 and other days 1
    const sold = history(TODAY, 90, (d) => (weekday(d) === 5 ? 4 : 1));
    // 5 on hand on a Monday: Mon..Thu sell ~1 each, Friday sells ~4 -> gone on Friday
    const weekdayAware = forecastStockOut({ sold, onHand: 5, today: TODAY })!;
    const flat = forecastStockOut({ sold: history(TODAY, 90, () => 10 / 7), onHand: 5, today: TODAY })!;
    expect(weekdayAware.date).toBe("2026-12-18"); // Friday
    expect(weekdayAware.weekday).toBe(5);
    expect(flat.date).not.toBe(weekdayAware.date);
    expect(weekdayAware.peak).toEqual({ weekday: 5, factor: 2.8 });
  });

  it("uses the weekday pattern only with 8 weeks of history", () => {
    const sold = history(TODAY, 40, (d) => (weekday(d) === 5 ? 4 : 1));
    expect(weekdayFactors(sold, TODAY, [...sold.keys()].sort()[0])).toBeNull();
    expect(forecastStockOut({ sold, onHand: 5, today: TODAY })!.peak).toBeNull();
  });

  it("says nothing on thin data, no demand or nothing on hand", () => {
    expect(forecastStockOut({ sold: history(TODAY, 20, () => 5), onHand: 10, today: TODAY })).toBeNull();
    expect(forecastStockOut({ sold: history(TODAY, 90, (d) => (d === day(TODAY, -80) ? 1 : 0)), onHand: 10, today: TODAY })).toBeNull();
    expect(forecastStockOut({ sold: history(TODAY, 90, () => 5), onHand: 0, today: TODAY })).toBeNull();
    expect(forecastStockOut({ sold: new Map(), onHand: 3, today: TODAY })).toBeNull();
  });

  it("matches the nightly EWMA: yesterday weighs most, days older than 90 do not count", () => {
    expect(ewmaPerDay(new Map([[day(TODAY, -1), 10]]), TODAY)).toBeCloseTo(1.5, 5);
    expect(ewmaPerDay(new Map([[day(TODAY, -2), 10]]), TODAY)).toBeCloseTo(1.275, 5);
    expect(ewmaPerDay(new Map([[day(TODAY, -91), 10]]), TODAY)).toBe(0);
    expect(ewmaPerDay(new Map([[TODAY, 10]]), TODAY)).toBe(0);
  });
});

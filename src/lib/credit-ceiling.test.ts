import { describe, expect, it } from "vitest";
import { balanceAboveCeiling, median, suggestCeiling, type CeilingEntry, ledgerToCeilingEntries } from "./credit-ceiling";

const NOW = "2026-12-13T09:00:00.000Z";
/** A ledger built oldest first; `daysAgo` at 10:00 Addis time. Balances are filled in. */
function book(rows: [daysAgo: number, kind: "debt" | "pay", amount: number][], startBalance = 0): CeilingEntry[] {
  let bal = startBalance;
  return rows.map(([daysAgo, kind, amount]) => {
    bal += kind === "debt" ? amount : -amount;
    const at = new Date(Date.parse("2026-12-13T07:00:00.000Z") - daysAgo * 86_400_000).toISOString();
    return { isDebt: kind === "debt", amount, at, balanceAfter: bal };
  });
}

describe("median", () => {
  it("odd and even counts", () => {
    expect(median([5, 1, 3])).toBe(3);
    expect(median([4, 1, 3, 2])).toBe(2.5);
  });
});

describe("suggestCeiling", () => {
  it("a steady payer: pays 3,000 about 10 days after each 3,000 debt -> 9,000 a month", () => {
    const s = suggestCeiling(
      book([
        [120, "debt", 3000], [110, "pay", 3000],
        [90, "debt", 3000], [80, "pay", 3000],
        [60, "debt", 3000], [50, "pay", 3000],
        [30, "debt", 3000], [20, "pay", 3000],
      ]),
      NOW,
    );
    expect(s).toEqual({ ceiling: 9000, typicalDays: 10, repayments: 4 });
  });

  it("a slow payer: 1,000 at a time, 45 days after the debt -> 700 (rounded to 100)", () => {
    const s = suggestCeiling(
      book([
        [150, "debt", 5000],
        [105, "pay", 1000], [100, "debt", 2000], [60, "pay", 1000], [30, "pay", 1000],
      ]),
      NOW,
    );
    // repayments at 105, 60, 30 days ago all pay into the 150-day debt: 45, 90, 120 days -> median 90
    expect(s).toEqual({ ceiling: 300, typicalDays: 90, repayments: 3 });
  });

  it("oldest debts are paid first, across several debts", () => {
    const s = suggestCeiling(
      book([
        [100, "debt", 1000], [95, "debt", 1000], [90, "pay", 1500], [80, "pay", 500], [70, "debt", 2000], [60, "pay", 2000],
      ]),
      NOW,
    );
    // 90 days ago pays into the 100-day debt (10 days); 80 ago into the 95-day debt (15); 60 ago into the 70-day (10)
    expect(s).toEqual({ ceiling: 4500, typicalDays: 10, repayments: 3 });
  });

  it("no suggestion with under 90 days of history", () => {
    expect(suggestCeiling(book([[80, "debt", 3000], [70, "pay", 1000], [60, "pay", 1000], [50, "pay", 1000]]), NOW)).toBeNull();
  });

  it("no suggestion with fewer than 3 repayments in the last 6 months", () => {
    expect(
      suggestCeiling(book([[400, "debt", 3000], [390, "pay", 1000], [300, "pay", 1000], [100, "pay", 500], [20, "pay", 500]]), NOW),
    ).toBeNull();
    expect(suggestCeiling([], NOW)).toBeNull();
  });

  it("a statement that starts mid-way: what was owed before the first row counts as one debt on that day", () => {
    const s = suggestCeiling(book([[120, "pay", 1000], [100, "pay", 1000], [80, "pay", 1000]], 5000), NOW);
    expect(s).toEqual({ ceiling: 1500, typicalDays: 20, repayments: 3 });
  });

  it("works in any row order (the statement comes newest first)", () => {
    const rows = book([
      [120, "debt", 3000], [110, "pay", 3000], [90, "debt", 3000], [80, "pay", 3000], [60, "debt", 3000], [50, "pay", 3000],
    ]);
    expect(suggestCeiling([...rows].reverse(), NOW)).toEqual(suggestCeiling(rows, NOW));
  });
});

describe("balanceAboveCeiling", () => {
  it("returns the balance after the sale only when it passes the ceiling", () => {
    expect(balanceAboveCeiling(2000, 1500, 3000)).toBe(3500);
    expect(balanceAboveCeiling(2000, 1000, 3000)).toBeNull();
    expect(balanceAboveCeiling(4000, 0, 3000)).toBeNull();
    expect(balanceAboveCeiling(2000, 1500, null)).toBeNull();
    expect(balanceAboveCeiling(0.1, 0.2, 0.25)).toBe(0.3);
  });
});

describe("ledgerToCeilingEntries", () => {
  it("works the balance after each row back from today's balance, oldest first", () => {
    const entries = ledgerToCeilingEntries(
      [
        { type: "repayment", amount: 500, createdAt: "2026-03-10T10:00:00Z" },
        { type: "debt", amount: 2000, createdAt: "2026-03-01T10:00:00Z" },
      ],
      1700, // 200 was owed before the first row shown
    );
    expect(entries).toEqual([
      { isDebt: true, amount: 2000, at: "2026-03-01T10:00:00Z", balanceAfter: 2200 },
      { isDebt: false, amount: 500, at: "2026-03-10T10:00:00Z", balanceAfter: 1700 },
    ]);
  });
});

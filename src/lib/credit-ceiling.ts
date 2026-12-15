/**
 * Suggested credit ceiling for one customer, from this business's own credit book: "what they demonstrably repay in a
 * month". ceiling = median(repayment amount over the last 6 months) x 30 / median(days to repay), rounded to 100
 * birr. Days to repay: repayments settle the oldest debts first (as on the ageing board); for each repayment, the
 * days since the oldest debt it pays into. Needs at least 90 days of history and 3 repayments in the last 6 months,
 * otherwise there is no suggestion. It only informs the person at the counter; the credit limit stays the only stop.
 */
export const MIN_HISTORY_DAYS = 90;
export const MIN_REPAYMENTS = 3;
export const WINDOW_DAYS = 182;

export type CeilingEntry = { isDebt: boolean; amount: number; at: string; balanceAfter: number };
export type CeilingSuggestion = { ceiling: number; typicalDays: number; repayments: number };

const DAY = 86_400_000;
/** Whole days between two instants, by the Addis Ababa calendar day (UTC+3, no daylight saving). */
function addisDayNumber(iso: string): number {
  return Math.floor((Date.parse(iso) + 3 * 3_600_000) / DAY);
}

export function median(values: number[]): number {
  const s = [...values].sort((a, b) => a - b);
  const mid = s.length >> 1;
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
}

/**
 * `entries` are statement rows in any order (the statement may hold only the latest rows; whatever was owed before
 * the oldest row shown is treated as one debt on that row's day). `now` is an ISO instant.
 */
export function suggestCeiling(entries: CeilingEntry[], now: string): CeilingSuggestion | null {
  if (entries.length === 0) return null;
  const rows = [...entries].sort((a, b) => Date.parse(a.at) - Date.parse(b.at));
  const today = addisDayNumber(now);
  const firstDay = addisDayNumber(rows[0].at);
  if (today - firstDay < MIN_HISTORY_DAYS) return null;

  // Open debts, oldest first: [day, amount left].
  const open: [number, number][] = [];
  const first = rows[0];
  const before = Math.round((first.balanceAfter - (first.isDebt ? first.amount : -first.amount)) * 100) / 100;
  if (before > 0) open.push([firstDay, before]);

  const amounts: number[] = [];
  const days: number[] = [];
  for (const row of rows) {
    const day = addisDayNumber(row.at);
    if (row.isDebt) {
      if (row.amount > 0) open.push([day, row.amount]);
      continue;
    }
    let left = row.amount;
    let oldest: number | null = null;
    while (left > 0.004 && open.length > 0) {
      const head = open[0];
      if (oldest === null) oldest = head[0];
      const take = Math.min(head[1], left);
      head[1] -= take;
      left -= take;
      if (head[1] <= 0.004) open.shift();
    }
    if (today - day <= WINDOW_DAYS && row.amount > 0) {
      amounts.push(row.amount);
      days.push(oldest === null ? 0 : Math.max(0, day - oldest));
    }
  }
  if (amounts.length < MIN_REPAYMENTS) return null;

  const typicalDays = Math.max(1, Math.round(median(days)));
  const ceiling = Math.max(100, Math.round((median(amounts) * 30) / typicalDays / 100) * 100);
  return { ceiling, typicalDays, repayments: amounts.length };
}

/**
 * At the counter: the shop's balance after this credit, when it goes above the suggested ceiling (and this sale
 * adds to the debt), else null. Informs only; the database applies the credit limit.
 */
export function balanceAboveCeiling(balance: number, onCredit: number, ceiling: number | null): number | null {
  if (ceiling === null || !(onCredit > 0)) return null;
  const after = Math.round((balance + onCredit) * 100) / 100;
  return after > ceiling ? after : null;
}

/**
 * Credit-book rows (any order, possibly only the newest ones) as ceiling entries with the balance after each row,
 * worked back from the customer's balance today.
 */
export function ledgerToCeilingEntries(
  ledger: readonly { type: string; amount: number; createdAt: string }[],
  balanceNow: number,
): CeilingEntry[] {
  const rows = [...ledger].sort((a, b) => Date.parse(a.createdAt) - Date.parse(b.createdAt));
  const effect = (r: { type: string; amount: number }) => (r.type === "debt" ? r.amount : -r.amount);
  let running = Math.round((balanceNow - rows.reduce((sum, r) => sum + effect(r), 0)) * 100) / 100;
  return rows.map((r) => {
    running = Math.round((running + effect(r)) * 100) / 100;
    return { isDebt: r.type === "debt", amount: r.amount, at: r.createdAt, balanceAfter: running };
  });
}

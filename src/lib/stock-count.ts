/** Why the shelf and the app disagree. Kept with the movement, so the owner sees later where stock went. */
export const COUNT_REASONS = ["counted", "broken", "own_use", "sent_back"] as const;
export type CountReason = (typeof COUNT_REASONS)[number];

export type Batch = { id: string; qty: number };
export type CountPlan = { set: { batch: string; qty: number }[]; /** Goes in as a new delivery, when there is none to add to. */ receive: number };

const round = (n: number) => Math.round(n * 1000) / 1000;

/**
 * How to make the stock equal to what was counted. Missing pieces come off the oldest delivery first, the way parts
 * go onto jobs; pieces found are added to the newest one. `batches` run from oldest to newest.
 */
export function planCount(batches: readonly Batch[], counted: number): CountPlan {
  let diff = round(counted - batches.reduce((sum, b) => sum + b.qty, 0));
  const set: CountPlan["set"] = [];
  if (diff > 0) {
    const newest = batches.at(-1);
    return newest ? { set: [{ batch: newest.id, qty: round(newest.qty + diff) }], receive: 0 } : { set: [], receive: diff };
  }
  for (const b of batches) {
    if (diff >= 0) break;
    if (b.qty <= 0) continue;
    const take = Math.min(b.qty, -diff);
    set.push({ batch: b.id, qty: round(b.qty - take) });
    diff = round(diff + take);
  }
  return { set, receive: 0 };
}

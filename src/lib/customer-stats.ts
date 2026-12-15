/** A customer's history with the garage, from their handed-over jobs. */
export type CustomerStats = { jobs: number; billed: number; firstAt: string | null; lastAt: string | null };

export function customerStats(jobs: readonly { total: number; deliveredAt: string | null }[]): CustomerStats {
  let billed = 0;
  let count = 0;
  let first: string | null = null;
  let last: string | null = null;
  for (const j of jobs) {
    if (!j.deliveredAt || Number.isNaN(Date.parse(j.deliveredAt))) continue;
    count += 1;
    billed += Number.isFinite(j.total) ? j.total : 0;
    if (first === null || Date.parse(j.deliveredAt) < Date.parse(first)) first = j.deliveredAt;
    if (last === null || Date.parse(j.deliveredAt) > Date.parse(last)) last = j.deliveredAt;
  }
  return { jobs: count, billed: Math.round(billed * 100) / 100, firstAt: first, lastAt: last };
}

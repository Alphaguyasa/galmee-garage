/**
 * "When were the brake pads last changed?" — every part ever put on a car, once, with the last
 * time it went on, the odometer then, and how many times it has been fitted. Built from the car's
 * job history (cancelled jobs are not in it; reversed part lines are already left out).
 */

export type FittedJob = {
  status: string;
  openedAt: string;
  deliveredAt: string | null;
  odometerKm: number | null;
  parts: readonly { name: string; qty: number }[];
};

export type FittedPart = { name: string; lastAt: string; lastKm: number | null; times: number; qty: number };

/** Same part whatever the spacing or letter case it was typed with. */
function partKey(name: string): string {
  return name.replace(/\s+/g, " ").trim().toLocaleLowerCase();
}

export function lastFitted(jobs: readonly FittedJob[]): FittedPart[] {
  const byPart = new Map<string, FittedPart>();
  for (const job of jobs) {
    if (job.status === "cancelled") continue;
    const at = job.deliveredAt ?? job.openedAt;
    if (Number.isNaN(Date.parse(at))) continue;
    const seen = new Set<string>();
    for (const p of job.parts) {
      const name = p.name.replace(/\s+/g, " ").trim();
      if (!name) continue;
      const key = partKey(name);
      const row = byPart.get(key);
      const qty = Number.isFinite(p.qty) ? p.qty : 0;
      if (!row) {
        byPart.set(key, { name, lastAt: at, lastKm: job.odometerKm, times: 1, qty });
        seen.add(key);
        continue;
      }
      row.qty += qty;
      // Two lines of the same part on one job are one fitting.
      if (!seen.has(key)) row.times += 1;
      seen.add(key);
      if (Date.parse(at) > Date.parse(row.lastAt)) {
        row.lastAt = at;
        row.lastKm = job.odometerKm;
        row.name = name;
      }
    }
  }
  return [...byPart.values()].sort((a, b) => Date.parse(b.lastAt) - Date.parse(a.lastAt) || a.name.localeCompare(b.name));
}

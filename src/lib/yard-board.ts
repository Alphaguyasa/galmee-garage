/** A car is flagged when it has been in the yard longer than this many whole days. */
export const STALE_AFTER_DAYS = 7;

/** The order the board shows the yard in: what needs a mechanic, what is stuck on parts, what can go home. */
export const YARD_ORDER = ["open", "in_progress", "waiting_parts", "ready"] as const;
export type YardStatus = (typeof YARD_ORDER)[number];

type YardJob = { status: string; openedAt: string };

export type YardEntry<J> = { job: J; days: number; stale: boolean };
export type YardGroup<J> = { status: YardStatus; entries: YardEntry<J>[] };
export type YardBoard<J> = { groups: YardGroup<J>[]; total: number; stale: number; counts: Record<YardStatus, number> };

const DAY_MS = 86_400_000;

/** Whole days since the job was opened (0 on the day it came in; never negative). */
export function daysInYard(openedAt: string, now: Date): number {
  const opened = Date.parse(openedAt);
  if (Number.isNaN(opened)) return 0;
  return Math.max(0, Math.floor((now.getTime() - opened) / DAY_MS));
}

/**
 * The morning yard board: open jobs grouped by status (in YARD_ORDER, empty groups left out),
 * oldest first in each group, every job with its days in the yard and a flag past STALE_AFTER_DAYS.
 * Delivered and cancelled jobs are not in the yard and are dropped.
 */
export function buildYardBoard<J extends YardJob>(jobs: readonly J[], now: Date): YardBoard<J> {
  const counts = Object.fromEntries(YARD_ORDER.map((s) => [s, 0])) as Record<YardStatus, number>;
  const byStatus = new Map<YardStatus, YardEntry<J>[]>();
  let stale = 0;
  let total = 0;
  for (const job of jobs) {
    if (!(YARD_ORDER as readonly string[]).includes(job.status)) continue;
    const status = job.status as YardStatus;
    const days = daysInYard(job.openedAt, now);
    const entry = { job, days, stale: days > STALE_AFTER_DAYS };
    if (entry.stale) stale++;
    total++;
    counts[status]++;
    byStatus.set(status, [...(byStatus.get(status) ?? []), entry]);
  }
  const groups = YARD_ORDER.flatMap((status) => {
    const entries = byStatus.get(status);
    if (!entries) return [];
    entries.sort((a, b) => b.days - a.days || Date.parse(a.job.openedAt) - Date.parse(b.job.openedAt));
    return [{ status, entries }];
  });
  return { groups, total, stale, counts };
}

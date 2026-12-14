/**
 * Unpaid jobs by age: how long each balance has been owed, grouped into the buckets an owner
 * chases by (this month, last month, older). A handed-over job has owed since the hand-over;
 * a car still in the yard since it was ready (or opened, if not ready yet).
 */

export const AGING_BUCKETS = ["0_30", "31_60", "61_90", "over_90"] as const;
export type AgingBucket = (typeof AGING_BUCKETS)[number];

type OwedJob = { balance: number; openedAt: string; readyAt: string | null; deliveredAt: string | null };

const DAY_MS = 86_400_000;

export function owedSince(job: OwedJob): string {
  return job.deliveredAt ?? job.readyAt ?? job.openedAt;
}

/** Whole days the balance has been owed (0 on the day; never negative). */
export function owedDays(job: OwedJob, now: Date): number {
  const since = Date.parse(owedSince(job));
  if (Number.isNaN(since)) return 0;
  return Math.max(0, Math.floor((now.getTime() - since) / DAY_MS));
}

export function agingBucket(days: number): AgingBucket {
  if (days <= 30) return "0_30";
  if (days <= 60) return "31_60";
  if (days <= 90) return "61_90";
  return "over_90";
}

export type AgingSummary<J> = {
  /** Oldest debt first. */
  rows: { job: J; days: number; bucket: AgingBucket }[];
  buckets: Record<AgingBucket, { count: number; amount: number }>;
  total: number;
};

const round2 = (n: number) => Math.round(n * 100) / 100;

export function agingSummary<J extends OwedJob>(jobs: readonly J[], now: Date): AgingSummary<J> {
  const buckets = Object.fromEntries(AGING_BUCKETS.map((b) => [b, { count: 0, amount: 0 }])) as AgingSummary<J>["buckets"];
  let total = 0;
  const rows = jobs
    .filter((j) => j.balance > 0)
    .map((job) => {
      const days = owedDays(job, now);
      const bucket = agingBucket(days);
      buckets[bucket].count++;
      buckets[bucket].amount = round2(buckets[bucket].amount + job.balance);
      total += job.balance;
      return { job, days, bucket };
    })
    .sort((a, b) => b.days - a.days);
  return { rows, buckets, total: round2(total) };
}

/**
 * The owner's end-of-day look on the home screen: what was handed over and collected today,
 * and the cars that are ready but not yet paid for (money sitting in the yard).
 */

export type TodayDay = { jobsDelivered: number; parts: number; labour: number; collected: number };
export type YardJob = { status: string; balance: number };

export type TodaySummary = {
  handedOver: number;
  /** Parts and labour on the jobs handed over today. */
  work: number;
  collected: number;
  readyUnpaid: { count: number; balance: number };
};

const round2 = (n: number) => Math.round(n * 100) / 100;

export function todaySummary(days: readonly TodayDay[], openJobs: readonly YardJob[]): TodaySummary {
  let handedOver = 0;
  let work = 0;
  let collected = 0;
  for (const d of days) {
    handedOver += d.jobsDelivered;
    work += d.parts + d.labour;
    collected += d.collected;
  }
  let count = 0;
  let balance = 0;
  for (const j of openJobs) {
    if (j.status === "ready" && j.balance > 0) {
      count++;
      balance += j.balance;
    }
  }
  return { handedOver, work: round2(work), collected: round2(collected), readyUnpaid: { count, balance: round2(balance) } };
}

/** One amount for several unpaid jobs: which part goes to which job. The oldest is paid off first. */
export type JobOwing = { id: string; jobNo: number; plate: string; balance: number };
export type JobPart = { job: string; amount: number };

/** Null when the amount is nothing, or more than the jobs owe together. */
export function splitOverJobs(amount: number, jobs: readonly JobOwing[]): JobPart[] | null {
  let left = Math.round(amount * 100);
  if (!(left > 0)) return null;
  const parts: JobPart[] = [];
  for (const j of jobs) {
    const take = Math.min(left, Math.round(j.balance * 100));
    if (take <= 0) continue;
    parts.push({ job: j.id, amount: take / 100 });
    left -= take;
  }
  return left > 0 ? null : parts;
}

export function owedTogether(jobs: readonly JobOwing[]): number {
  return jobs.reduce((n, j) => n + Math.max(0, Math.round(j.balance * 100)), 0) / 100;
}

/**
 * A customer's account over a period: what every car handed over cost and what was paid for it, with the balance after
 * each line. For a company with many cars, which pays once a month against a list.
 */
export type AccountJob = { id: string; jobNo: number; plate: string; car: string; total: number; deliveredAt: string };
export type AccountPayment = { id: string; jobId: string; amount: number; method: string; at: string };

export type AccountLine = {
  id: string; at: string; jobNo: number; jobId: string; plate: string; car: string;
  /** Null on a job; below zero when a payment was taken back. */
  method: string | null;
  charged: number; paid: number; balanceAfter: number;
};

const cents = (n: number) => Math.round(n * 100);

/** Oldest first. A car counts from its hand-over; money paid before that is shown with the hand-over, after the bill. */
export function accountLines(jobs: readonly AccountJob[], payments: readonly AccountPayment[]): AccountLine[] {
  const byId = new Map(jobs.map((j) => [j.id, j]));
  const rows = [
    ...jobs.map((j) => ({ id: j.id, at: j.deliveredAt, order: 0, job: j, method: null as string | null, amount: j.total })),
    ...payments.flatMap((p) => {
      const job = byId.get(p.jobId);
      return job ? [{ id: p.id, at: p.at > job.deliveredAt ? p.at : job.deliveredAt, order: 1, job, method: p.method as string | null, amount: p.amount }] : [];
    }),
  ].sort((a, b) => a.at.localeCompare(b.at) || a.order - b.order || a.job.jobNo - b.job.jobNo);
  let balance = 0;
  return rows.map((r) => {
    balance += r.method === null ? cents(r.amount) : -cents(r.amount);
    return {
      id: r.id, at: r.at, jobNo: r.job.jobNo, jobId: r.job.id, plate: r.job.plate, car: r.job.car, method: r.method,
      charged: r.method === null ? r.amount : 0, paid: r.method === null ? 0 : r.amount, balanceAfter: balance / 100,
    };
  });
}

export type AccountPeriod = { opening: number; lines: AccountLine[]; cars: number; charged: number; paid: number; closing: number };

/** The account cut to the days `from`..`to` (both counted; empty = from the start / up to today). `day` gives the day in Addis Ababa. */
export function accountPeriod(lines: readonly AccountLine[], from: string, to: string, day: (at: string) => string): AccountPeriod {
  let opening = 0;
  const inside: AccountLine[] = [];
  for (const l of lines) {
    const d = day(l.at);
    if (from && d < from) opening = l.balanceAfter;
    else if (!to || d <= to) inside.push(l);
  }
  const charged = inside.reduce((n, l) => n + cents(l.charged), 0);
  const paid = inside.reduce((n, l) => n + cents(l.paid), 0);
  return {
    opening, lines: inside, cars: new Set(inside.filter((l) => l.method === null).map((l) => l.plate)).size,
    charged: charged / 100, paid: paid / 100, closing: (cents(opening) + charged - paid) / 100,
  };
}

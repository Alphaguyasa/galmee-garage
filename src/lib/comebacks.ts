/**
 * Comebacks: a car that is back in the garage soon after it was handed over. Usually the same
 * fault not fixed, sometimes a new one, either way the owner wants to see it. Computed from the
 * job cards alone; no extra data is kept.
 */

/** A car back within this many days of its last hand-over counts as a comeback. */
export const COMEBACK_DAYS = 30;

const DAY_MS = 86_400_000;

export type ComebackJob = {
  id: string;
  vehicleId: string;
  status: string;
  openedAt: string;
  deliveredAt: string | null;
  mechanicId: string | null;
  mechanicName: string | null;
};

export type Comeback<J extends ComebackJob> = { job: J; previous: J; days: number };

/** Whole days from the earlier hand-over to the new job's opening (never negative). */
export function daysBetween(fromIso: string, toIso: string): number {
  return Math.max(0, Math.floor((Date.parse(toIso) - Date.parse(fromIso)) / DAY_MS));
}

/**
 * The car's last hand-over before `job` was opened, when it was at most `days` earlier.
 * `history` is any list of the same car's jobs (order does not matter); the job itself,
 * cancelled jobs and jobs never handed over are ignored.
 */
export function findComeback<J extends ComebackJob>(job: J, history: readonly J[], days = COMEBACK_DAYS): Comeback<J> | null {
  if (job.status === "cancelled") return null;
  const opened = Date.parse(job.openedAt);
  if (Number.isNaN(opened)) return null;
  let previous: J | null = null;
  let previousAt = -Infinity;
  for (const h of history) {
    if (h.id === job.id || h.vehicleId !== job.vehicleId || h.status !== "delivered" || !h.deliveredAt) continue;
    const at = Date.parse(h.deliveredAt);
    if (Number.isNaN(at) || at > opened || at <= previousAt) continue;
    previous = h;
    previousAt = at;
  }
  if (!previous) return null;
  const gap = daysBetween(previous.deliveredAt as string, job.openedAt);
  return gap <= days ? { job, previous, days: gap } : null;
}

export type MechanicComebacks = { mechanicId: string | null; name: string | null; handedOver: number; comebacks: number };

/**
 * Comebacks among jobs opened in [fromIso, toIso), and per mechanic of the EARLIER job how many
 * of the cars they handed over in the period came back. `jobs` must reach `days` before
 * `fromIso` so a comeback early in the period still finds its earlier job.
 */
export function comebackReport<J extends ComebackJob>(
  jobs: readonly J[],
  fromIso: string,
  toIso: string,
  days = COMEBACK_DAYS,
): { comebacks: Comeback<J>[]; byMechanic: MechanicComebacks[]; handedOver: number } {
  const from = Date.parse(fromIso);
  const to = Date.parse(toIso);
  const byVehicle = new Map<string, J[]>();
  for (const j of jobs) byVehicle.set(j.vehicleId, [...(byVehicle.get(j.vehicleId) ?? []), j]);

  const comebacks: Comeback<J>[] = [];
  for (const j of jobs) {
    const opened = Date.parse(j.openedAt);
    if (!(opened >= from && opened < to)) continue;
    const c = findComeback(j, byVehicle.get(j.vehicleId) ?? [], days);
    if (c) comebacks.push(c);
  }
  comebacks.sort((a, b) => a.days - b.days || Date.parse(b.job.openedAt) - Date.parse(a.job.openedAt));

  const stats = new Map<string, MechanicComebacks>();
  const key = (id: string | null) => id ?? "";
  const row = (j: J) => {
    const k = key(j.mechanicId);
    let r = stats.get(k);
    if (!r) stats.set(k, (r = { mechanicId: j.mechanicId, name: j.mechanicName, handedOver: 0, comebacks: 0 }));
    return r;
  };
  let handedOver = 0;
  for (const j of jobs) {
    if (j.status !== "delivered" || !j.deliveredAt) continue;
    const at = Date.parse(j.deliveredAt);
    if (!(at >= from && at < to)) continue;
    handedOver += 1;
    row(j).handedOver += 1;
  }
  for (const c of comebacks) row(c.previous).comebacks += 1;

  const byMechanic = [...stats.values()].sort(
    (a, b) => b.comebacks - a.comebacks || b.handedOver - a.handedOver || (a.name ?? "￿").localeCompare(b.name ?? "￿"),
  );
  return { comebacks, byMechanic, handedOver };
}

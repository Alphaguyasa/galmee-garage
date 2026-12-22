/** Cars that used to come and stopped: who to call on a slow day. */
const DAY = 24 * 60 * 60 * 1000;
/** A car without a rhythm of its own counts as quiet after half a year. */
export const QUIET_AFTER_DAYS = 180;
/** No car is called quiet earlier than this, however often it used to come. */
export const QUIET_MIN_DAYS = 90;
/** After two years the car is most likely sold or gone. */
export const GONE_AFTER_DAYS = 730;
/** Visits closer together than this are one repair in two parts, not a rhythm. */
const SAME_VISIT_DAYS = 14;

export type VisitRow = { vehicleId: string; status: string; openedAt: string; deliveredAt: string | null; total: number };

export type QuietCar = {
  vehicleId: string;
  lastDay: string;
  daysAgo: number;
  /** Hand-overs, all of them. */
  visits: number;
  spent: number;
  /** Usual days between visits; null when the car came fewer than three times. */
  usualDays: number | null;
};

function median(values: number[]): number {
  const s = [...values].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
}

/**
 * Cars handed over before and not seen since: past twice their usual gap between visits, or past half a year when they
 * have no usual gap. A car standing in the garage now is not quiet. The ones who spent most come first.
 */
export function quietCars(rows: readonly VisitRow[], now: Date): QuietCar[] {
  const cars = new Map<string, VisitRow[]>();
  for (const r of rows) {
    if (r.status === "cancelled") continue;
    const list = cars.get(r.vehicleId);
    if (list) list.push(r);
    else cars.set(r.vehicleId, [r]);
  }
  const out: QuietCar[] = [];
  for (const [vehicleId, all] of cars) {
    const done = all.filter((r): r is VisitRow & { deliveredAt: string } => r.status === "delivered" && r.deliveredAt !== null);
    if (done.length === 0 || done.length < all.length) continue;
    const opened = done.map((r) => Date.parse(r.openedAt)).sort((a, b) => a - b);
    const gaps = opened.slice(1).map((t, i) => (t - opened[i]) / DAY).filter((d) => d >= SAME_VISIT_DAYS);
    const usualDays = gaps.length >= 2 ? Math.round(median(gaps)) : null;
    const last = done.reduce((a, b) => (Date.parse(a.deliveredAt) >= Date.parse(b.deliveredAt) ? a : b)).deliveredAt;
    const daysAgo = Math.floor((now.getTime() - Date.parse(last)) / DAY);
    const limit = usualDays === null ? QUIET_AFTER_DAYS : Math.max(QUIET_MIN_DAYS, usualDays * 2);
    if (daysAgo < limit || daysAgo > GONE_AFTER_DAYS) continue;
    out.push({ vehicleId, lastDay: last, daysAgo, visits: done.length, spent: Math.round(done.reduce((s, r) => s + r.total, 0) * 100) / 100, usualDays });
  }
  return out.sort((a, b) => b.spent - a.spent || a.daysAgo - b.daysAgo || a.vehicleId.localeCompare(b.vehicleId));
}

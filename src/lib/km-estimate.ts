/**
 * How far a car is driven, from the odometer readings written on its job cards. Most cars only
 * get a reading when they come in, so between visits the garage can only estimate.
 */

export type KmReading = { at: string; km: number | null };

export type KmEstimate = {
  /** Average km per month between the first and the last usable reading. */
  kmPerMonth: number;
  /** Estimated odometer today, rounded to 100 km. */
  kmNow: number;
  /** The newest reading the estimate starts from. */
  lastKm: number;
  lastAt: string;
};

const DAY_MS = 86_400_000;
const DAYS_PER_MONTH = 30.44;

/** Readings must span at least this many days before a rate means anything. */
export const MIN_SPAN_DAYS = 30;

/**
 * The car's driving rate and an estimate of its odometer at `nowIso`, or null when the readings
 * cannot support one (fewer than two, too close together, or not going up). Readings that are
 * missing, not positive or lower than an earlier one (a typo or a replaced dashboard) are skipped.
 */
export function estimateKm(readings: readonly KmReading[], nowIso: string, minSpanDays = MIN_SPAN_DAYS): KmEstimate | null {
  const usable = readings
    .flatMap((r) => (r.km != null && r.km > 0 && !Number.isNaN(Date.parse(r.at)) ? [{ t: Date.parse(r.at), km: r.km, at: r.at }] : []))
    .sort((a, b) => a.t - b.t);
  const rising: typeof usable = [];
  for (const r of usable) {
    const prev = rising[rising.length - 1];
    if (!prev || r.km >= prev.km) rising.push(r);
  }
  if (rising.length < 2) return null;
  const first = rising[0];
  const last = rising[rising.length - 1];
  const spanDays = (last.t - first.t) / DAY_MS;
  if (spanDays < minSpanDays || last.km <= first.km) return null;

  const perDay = (last.km - first.km) / spanDays;
  const sinceDays = Math.max(0, (Date.parse(nowIso) - last.t) / DAY_MS);
  return {
    kmPerMonth: Math.round((perDay * DAYS_PER_MONTH) / 10) * 10,
    kmNow: Math.round((last.km + perDay * sinceDays) / 100) * 100,
    lastKm: last.km,
    lastAt: last.at,
  };
}

/** Months, rounded up, until the estimate reaches `targetKm` (0 when it has probably passed it already). */
export function monthsUntilKm(targetKm: number, estimate: Pick<KmEstimate, "kmNow" | "kmPerMonth">): number {
  if (estimate.kmPerMonth <= 0) return Number.POSITIVE_INFINITY;
  const left = targetKm - estimate.kmNow;
  return left <= 0 ? 0 : Math.ceil(left / estimate.kmPerMonth);
}

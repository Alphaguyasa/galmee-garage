/**
 * The windscreen sticker printed when a car is handed over: when the next service is due, by date
 * and/or km, counted from this job (its odometer reading and its hand-over day). Same arithmetic
 * as the database's service-due view, so the sticker and the reminder agree.
 */

export type StickerPlan = { everyKm: number | null; everyMonths: number | null };
export type NextService = { nextKm: number | null; nextDate: string | null };

const pad = (n: number) => String(n).padStart(2, "0");

/** ISO date plus whole months; the day is clamped to the end of a shorter month (31 Jan + 1 month = 28/29 Feb). */
export function addMonths(isoDate: string, months: number): string {
  const [y, m, d] = isoDate.slice(0, 10).split("-").map(Number);
  const total = y * 12 + (m - 1) + months;
  const year = Math.floor(total / 12);
  const month = (total % 12) + 1;
  const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
  return `${year}-${pad(month)}-${pad(Math.min(d, lastDay))}`;
}

/**
 * Next service from this job. `fromDate` is the job's hand-over day in Addis Ababa (today if not handed over yet).
 * Returns null when the car has no plan, or nothing on the plan can be worked out (km only, but no odometer reading).
 */
export function nextService(plan: StickerPlan | null, odometerKm: number | null, fromDate: string): NextService | null {
  if (!plan) return null;
  const nextKm = plan.everyKm && odometerKm !== null && odometerKm >= 0 ? odometerKm + plan.everyKm : null;
  const nextDate = plan.everyMonths ? addMonths(fromDate, plan.everyMonths) : null;
  return nextKm === null && nextDate === null ? null : { nextKm, nextDate };
}

/** Addis Ababa calendar day (UTC+3, no daylight saving) of a timestamp. */
export function addisDay(timestamp: string | number | Date): string {
  return new Date(new Date(timestamp).getTime() + 3 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

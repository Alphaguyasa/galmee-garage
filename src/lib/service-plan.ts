/**
 * Service plans: every N km and/or every N months after the last handed-over job.
 * Same limits as the database (500-100,000 km, 1-36 months, at least one of the two).
 */

export type ServicePlanInput = { ok: true; everyKm: number | null; everyMonths: number | null } | { ok: false; error: "service_none" | "service_km" | "service_months" };

function whole(raw: string): number | null | "bad" {
  const s = raw.trim().replace(/[,\s]/g, "");
  if (s === "") return null;
  if (!/^\d+$/.test(s)) return "bad";
  return Number(s);
}

export function parseServicePlan(km: string, months: string): ServicePlanInput {
  const k = whole(km);
  const m = whole(months);
  if (k === "bad" || (k !== null && (k < 500 || k > 100_000))) return { ok: false, error: "service_km" };
  if (m === "bad" || (m !== null && (m < 1 || m > 36))) return { ok: false, error: "service_months" };
  if (k === null && m === null) return { ok: false, error: "service_none" };
  return { ok: true, everyKm: k, everyMonths: m };
}

export type ServiceDueRow = { nextDate: string | null; nextKm: number | null; lastKm: number | null; lastDate: string | null; currentKm?: number | null };

/** The database queues a km reminder from this many km before the service, so the list says "soon" from there too. */
export const SOON_KM = 500;

/**
 * How close the next service is, by date or by the newest odometer reading, whichever comes first: "due" when
 * reached, "soon" within the days given or the last 500 km, "ok" when later, "unknown" when the car has no handed-over job yet (nothing to count from).
 */
export function serviceState(row: ServiceDueRow, today: string, soonDays = 7): "due" | "soon" | "ok" | "unknown" {
  if (!row.nextDate && row.nextKm == null) return "unknown";
  const kmLeft = row.nextKm != null && row.currentKm != null ? row.nextKm - row.currentKm : null;
  if (kmLeft !== null && kmLeft <= 0) return "due";
  if (row.nextDate) {
    if (row.nextDate <= today) return "due";
    const days = (Date.parse(`${row.nextDate}T00:00:00Z`) - Date.parse(`${today}T00:00:00Z`)) / 86_400_000;
    if (days <= soonDays) return "soon";
  }
  return kmLeft !== null && kmLeft <= SOON_KM ? "soon" : "ok";
}

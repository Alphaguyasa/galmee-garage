import { dayStartUtc, shiftDay } from "@/lib/galmee/eth-calendar";

/** The hours a garage normally works; free time is only counted inside them. Bookings may fall outside. */
export const OPEN_FROM = 8 * 60;
export const OPEN_TO = 18 * 60;

/** Lengths offered for a booking, in minutes (the database allows up to 12 hours). */
export const BAY_LENGTHS = [30, 60, 90, 120, 180, 240, 360, 480, 720] as const;

const pad = (n: number) => String(n).padStart(2, "0");
const MINUTE = 60_000;
export const DAY_MINUTES = 1440;

/** Minutes after midnight as a 24-hour clock; the end of the day is 24:00. */
export const clock = (minutes: number) => `${pad(Math.floor(minutes / 60))}:${pad(minutes % 60)}`;

const PART_OF_DAY = {
  am: ["ሌሊት", "ጠዋት", "ከሰዓት", "ምሽት"],
  om: ["halkan", "ganama", "waaree booda", "galgala"],
} as const;

/** The same time on the Ethiopian clock, which starts at 6 in the morning: 09:00 is 3:00 in the morning. */
export function ethClock(minutes: number, lang: "am" | "om"): string {
  const hour = Math.floor(minutes / 60) % 24;
  return `${((hour + 5) % 12) + 1}:${pad(minutes % 60)} ${PART_OF_DAY[lang][Math.floor(hour / 6)]}`;
}

/** A time as the reader says it: the 24-hour clock, with the Ethiopian clock beside it in Amharic and Afaan Oromo. */
export function clockLabel(minutes: number, locale: string): string {
  return locale === "am" || locale === "om" ? `${clock(minutes)} (${ethClock(minutes, locale)})` : clock(minutes);
}

/** Start times offered in the form: every half hour from 06:00 to 21:30. */
export const START_TIMES: readonly number[] = Array.from({ length: 32 }, (_, i) => 360 + i * 30);

/** The part of a booking that falls on `day` (Addis Ababa), in minutes after midnight. */
export function minutesOn(day: string, startsAt: string, endsAt: string): { from: number; to: number } {
  const zero = Date.parse(dayStartUtc(day));
  const at = (iso: string) => Math.min(DAY_MINUTES, Math.max(0, Math.round((Date.parse(iso) - zero) / MINUTE)));
  return { from: at(startsAt), to: at(endsAt) };
}

/** The UTC instants of a booking that starts `start` minutes into `day` and lasts `length` minutes. */
export function bookingTimes(day: string, start: number, length: number): { starts: string; ends: string } {
  const at = Date.parse(dayStartUtc(day)) + start * MINUTE;
  return { starts: new Date(at).toISOString(), ends: new Date(at + length * MINUTE).toISOString() };
}

export type Span = { from: number; to: number };

/** Free stretches of at least half an hour inside working hours, after `notBefore` (now, when the day is today). */
export function freeSpans(taken: readonly Span[], notBefore = 0): Span[] {
  const free: Span[] = [];
  let at = Math.max(OPEN_FROM, Math.ceil(notBefore / 30) * 30);
  for (const t of [...taken].sort((a, b) => a.from - b.from)) {
    if (t.from > at) free.push({ from: at, to: Math.min(t.from, OPEN_TO) });
    at = Math.max(at, t.to);
  }
  if (at < OPEN_TO) free.push({ from: at, to: OPEN_TO });
  return free.filter((s) => s.to - s.from >= 30);
}

/** The start time to offer first: the first free stretch of any bay, on a half hour. */
export function firstFreeStart(perBay: readonly Span[][]): number {
  const starts = perBay.flatMap((spans) => spans.map((s) => Math.ceil(s.from / 30) * 30));
  const first = starts.length > 0 ? Math.min(...starts) : OPEN_FROM;
  return START_TIMES.includes(first) ? first : OPEN_FROM;
}

/** The day asked for in the address, or today when it is missing, broken or more than a year away. */
export function bayDay(raw: string | undefined, today: string): string {
  if (!raw || !/^\d{4}-\d{2}-\d{2}$/.test(raw) || Number.isNaN(Date.parse(raw)) || new Date(raw).toISOString().slice(0, 10) !== raw) return today;
  return raw >= shiftDay(today, -366) && raw <= shiftDay(today, 366) ? raw : today;
}

export type FreeSlot = { day: string; bayId: string; start: number };

/** How far ahead the next free times are looked for. */
export const LOOK_AHEAD_DAYS = 14;

/**
 * The earliest free time of each day that fits a job of `length` minutes in working hours, on whichever bay is
 * free first; at most `max` days, counted from `today` and never before `nowMinutes` on that day.
 */
export function nextFreeSlots(
  bayIds: readonly string[],
  bookings: readonly { bayId: string; startsAt: string; endsAt: string }[],
  { today, nowMinutes, length, max = 3 }: { today: string; nowMinutes: number; length: number; max?: number },
): FreeSlot[] {
  const found: FreeSlot[] = [];
  for (let i = 0; i < LOOK_AHEAD_DAYS && found.length < max; i++) {
    const day = shiftDay(today, i);
    let best: FreeSlot | null = null;
    for (const bayId of bayIds) {
      const taken = bookings.filter((b) => b.bayId === bayId).map((b) => minutesOn(day, b.startsAt, b.endsAt)).filter((s) => s.to > s.from);
      for (const span of freeSpans(taken, i === 0 ? nowMinutes : 0)) {
        const start = Math.ceil(span.from / 30) * 30;
        if (start + length <= span.to && (!best || start < best.start)) best = { day, bayId, start };
      }
    }
    if (best) found.push(best);
  }
  return found;
}

import { ethiopianToJdn, gregorianToJdn, isEthiopianLeapYear, jdnToGregorian, parseGregorian, toEthiopian } from "@/lib/ethiopian-date";

export const REPORT_RANGES = ["today", "week", "month", "7", "14", "30"] as const;
export type ReportRange = (typeof REPORT_RANGES)[number];
export const DEFAULT_REPORT_RANGE: ReportRange = "14";

export function parseReportRange(value: string | null | undefined): ReportRange {
  return REPORT_RANGES.find((r) => r === value) ?? DEFAULT_REPORT_RANGE;
}

function isoFromJdn(jdn: number): string {
  const { year, month, day } = jdnToGregorian(jdn);
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

/**
 * First and last day (Gregorian ISO, inclusive) of a report range ending today.
 * The week starts on Monday; the month is the current Ethiopian month.
 */
export function reportRangeDates(range: ReportRange, today: string): { from: string; to: string } {
  const todayJdn = gregorianToJdn(parseGregorian(today));
  let fromJdn: number;
  switch (range) {
    case "today":
      fromJdn = todayJdn;
      break;
    case "week":
      // JDN % 7 is 0 on Monday.
      fromJdn = todayJdn - (((todayJdn % 7) + 7) % 7);
      break;
    case "month": {
      const { year, month } = toEthiopian(parseGregorian(today));
      fromJdn = ethiopianToJdn({ year, month, day: 1 });
      break;
    }
    default:
      fromJdn = todayJdn - (Number(range) - 1);
  }
  return { from: isoFromJdn(fromJdn), to: today };
}

/** Today's date (Gregorian ISO) in Addis Ababa, UTC+3 with no daylight saving. */
export function addisToday(now: number = Date.now()): string {
  return new Date(now + 3 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

/** An Ethiopian calendar month. */
export type EthiopianMonth = { year: number; month: number };

export function currentEthiopianMonth(today: string): EthiopianMonth {
  const { year, month } = toEthiopian(parseGregorian(today));
  return { year, month };
}

/** Moves by whole months; the 13th month (Pagume) counts as a month. */
export function shiftEthiopianMonth({ year, month }: EthiopianMonth, delta: number): EthiopianMonth {
  const index = year * 13 + (month - 1) + delta;
  return { year: Math.floor(index / 13), month: (((index % 13) + 13) % 13) + 1 };
}

/**
 * First and last day (Gregorian ISO, inclusive) of an Ethiopian month, cut at
 * today for the current month. Null for a month that has not started yet.
 */
export function ethiopianMonthDates(m: EthiopianMonth, today: string): { from: string; to: string } | null {
  const fromJdn = ethiopianToJdn({ ...m, day: 1 });
  const length = m.month < 13 ? 30 : isEthiopianLeapYear(m.year) ? 6 : 5;
  const todayJdn = gregorianToJdn(parseGregorian(today));
  if (fromJdn > todayJdn) return null;
  return { from: isoFromJdn(fromJdn), to: isoFromJdn(Math.min(fromJdn + length - 1, todayJdn)) };
}

const pad = (n: number) => String(n).padStart(2, "0");
export const formatEthiopianMonth = ({ year, month }: EthiopianMonth): string => `${year}-${pad(month)}`;

/** "2019-02" from the address, or null when it is not a month. */
export function parseEthiopianMonth(value: string | null | undefined): EthiopianMonth | null {
  const m = /^(\d{4})-(\d{2})$/.exec(value ?? "");
  const month = Number(m?.[2]);
  return m && Number(m[1]) >= 1990 && month >= 1 && month <= 13 ? { year: Number(m[1]), month } : null;
}

export type ReportDays = {
  /** The range chosen, or null for an earlier month. */
  range: ReportRange | null;
  /** The month shown when the report is about one month. */
  month: EthiopianMonth | null;
  from: string;
  to: string;
  /** The same days for a link: `range=7` or `month=2019-02`. */
  query: string;
};

/** What a report page is about: a range ending today, or any Ethiopian month that has started. */
export function reportDays(asked: { range?: string | null; month?: string | null }, today: string, fallback: ReportRange = DEFAULT_REPORT_RANGE): ReportDays {
  const current = currentEthiopianMonth(today);
  const month = parseEthiopianMonth(asked.month);
  const dates = month && formatEthiopianMonth(month) !== formatEthiopianMonth(current) ? ethiopianMonthDates(month, today) : null;
  if (month && dates) return { range: null, month, ...dates, query: `month=${formatEthiopianMonth(month)}` };
  const range = month && !dates && formatEthiopianMonth(month) === formatEthiopianMonth(current) ? "month" : asked.range ? parseReportRange(asked.range) : fallback;
  return { range, month: range === "month" ? current : null, ...reportRangeDates(range, today), query: `range=${range}` };
}

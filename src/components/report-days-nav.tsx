import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import type { Locale } from "@/i18n/config";
import { ETHIOPIAN_MONTHS } from "@/lib/ethiopian-date";
import { addisToday, currentEthiopianMonth, ethiopianMonthDates, formatEthiopianMonth, REPORT_RANGES, shiftEthiopianMonth, type EthiopianMonth, type ReportDays, type ReportRange } from "@/lib/report-range";
import { cn } from "@/lib/utils";

/** The days a report is about: ranges that end today, or one Ethiopian month after the other. `more` stays in every link. */
export async function ReportDaysNav({ path, days, more = "", children }: { path: string; days: ReportDays; more?: string; children?: React.ReactNode }) {
  const [t, locale] = await Promise.all([getTranslations("reports"), getLocale() as Promise<Locale>]);
  const today = addisToday();
  const shown = days.month ?? currentEthiopianMonth(today);
  const name = (m: EthiopianMonth) => `${ETHIOPIAN_MONTHS[locale][m.month - 1]} ${m.year}`;
  const before = shiftEthiopianMonth(shown, -1);
  const after = shiftEthiopianMonth(shown, 1);
  const step = cn(buttonVariants({ variant: "ghost", size: "icon" }), "size-12");
  const label = (r: ReportRange) => (r === "today" ? t("today") : r === "week" ? t("thisWeek") : r === "month" ? t("thisMonth") : t("lastDays", { days: Number(r) }));
  return (
    <div className="grid gap-2 print:hidden">
      <nav className="flex flex-wrap gap-2" aria-label={t("range")}>
        {REPORT_RANGES.map((r) => (
          <Link key={r} href={`${path}?range=${r}${more}`} aria-current={r === days.range ? "page" : undefined} className={cn(buttonVariants({ variant: r === days.range ? "default" : "outline" }), r !== days.range && "bg-card")}>
            {label(r)}
          </Link>
        ))}
        {children}
      </nav>
      {days.month ? (
        <nav aria-label={t("months")} className="flex items-center justify-between gap-2 rounded-md border bg-card p-1 md:max-w-md">
          <Link href={`${path}?month=${formatEthiopianMonth(before)}${more}`} prefetch={false} className={step} aria-label={name(before)}>
            <ChevronLeft aria-hidden />
          </Link>
          <p className="num text-center font-semibold">{name(shown)}</p>
          {ethiopianMonthDates(after, today) ? (
            <Link href={`${path}?month=${formatEthiopianMonth(after)}${more}`} prefetch={false} className={step} aria-label={name(after)}>
              <ChevronRight aria-hidden />
            </Link>
          ) : (
            <span className="size-12" aria-hidden />
          )}
        </nav>
      ) : null}
    </div>
  );
}

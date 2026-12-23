import Link from "next/link";
import { redirect } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { Banknote, ClipboardList, Download, RotateCcw, Wallet } from "lucide-react";
import { DataList } from "@/components/galmee/data-list";
import { ListRow, ListSheet } from "@/components/galmee/list-row";
import { MoneySummaryCard } from "@/components/galmee/money-summary-card";
import { buttonVariants } from "@/components/ui/button";
import type { Locale } from "@/i18n/config";
import { formatEthiopianDate } from "@/lib/ethiopian-date";
import { cashDayStrings } from "@/lib/galmee/cash-day";
import { formatBirr } from "@/lib/money";
import { REPORT_RANGES, addisToday, parseReportRange, reportRangeDates, type ReportRange } from "@/lib/report-range";
import { cn } from "@/lib/utils";
import { dailyReport, labourByMechanic } from "@/server/dal/garage";
import { dailyCorrections } from "@/server/dal/money-fixes";
import { getSession } from "@/server/dal/session";

export default async function ReportsPage({ searchParams }: { searchParams: Promise<{ range?: string }> }) {
  const range = parseReportRange((await searchParams).range);
  const { profile } = await getSession();
  if (profile.role === "staff") redirect("/");
  const { from, to } = reportRangeDates(range, addisToday());
  const [days, mechanics, corrections, t, tx, tp, tb, locale] = await Promise.all([
    dailyReport(from, to),
    labourByMechanic(from, to),
    dailyCorrections(from, to),
    getTranslations("reports"),
    getTranslations("export"),
    getTranslations("pay"),
    getTranslations("comeback"),
    getLocale() as Promise<Locale>,
  ]);
  const rows = [...days].reverse();
  const parts = days.reduce((sum, d) => sum + d.parts, 0);
  const labour = days.reduce((sum, d) => sum + d.labour, 0);
  const collected = days.reduce((sum, d) => sum + d.collected, 0);
  const work = parts + labour;
  const discounts = corrections.reduce((sum, d) => sum + d.discounts, 0);
  const cancelled = corrections.reduce((sum, d) => sum + d.cancelled, 0);
  const cancelledCount = corrections.reduce((sum, d) => sum + d.cancelledCount, 0);
  return (
    <div className="grid max-w-3xl grid-cols-1 gap-4">
      <h1 className="text-[1.5625rem] leading-tight font-bold">{t("title")}</h1>
      <nav className="flex flex-wrap gap-2" aria-label={t("range")}>
        {REPORT_RANGES.map((r) => (
          <Link
            key={r}
            href={`/reports?range=${r}`}
            aria-current={r === range ? "page" : undefined}
            className={cn(buttonVariants({ variant: r === range ? "default" : "outline" }), r !== range && "bg-card")}
          >
            {rangeLabel(r, t)}
          </Link>
        ))}
        <a href={`/reports/export?range=${range}`} className={cn(buttonVariants({ variant: "outline" }), "bg-card")}>
          <Download aria-hidden />
          {t("export")}
        </a>
      </nav>
      <Link href="/cash" className={cn(buttonVariants({ variant: "outline", size: "lg" }), "h-auto min-h-12 justify-start bg-card py-3 text-left whitespace-normal md:max-w-md")}>
        <Banknote aria-hidden />
        {cashDayStrings(locale).link}
      </Link>
      <Link href="/reports/jobs" className={cn(buttonVariants({ variant: "outline", size: "lg" }), "h-auto min-h-12 justify-start bg-card py-3 text-left whitespace-normal md:max-w-md")}>
        <ClipboardList aria-hidden />
        {t("jobsLink")}
      </Link>
      <Link href="/reports/mechanics" className={cn(buttonVariants({ variant: "outline", size: "lg" }), "h-auto min-h-12 justify-start bg-card py-3 text-left whitespace-normal md:max-w-md")}>
        <Wallet aria-hidden />
        {tp("link")}
      </Link>
      <Link href="/reports/comebacks" className={cn(buttonVariants({ variant: "outline", size: "lg" }), "h-auto min-h-12 justify-start bg-card py-3 text-left whitespace-normal md:max-w-md")}>
        <RotateCcw aria-hidden />
        {tb("link")}
      </Link>
      <p className="text-sm text-muted-foreground">
        {from === to
          ? formatEthiopianDate(from, locale)
          : t("period", { from: formatEthiopianDate(from, locale, { withEra: false }), to: formatEthiopianDate(to, locale) })}
      </p>
      <div className="grid gap-2 sm:grid-cols-2">
        <MoneySummaryCard label={t("collected")} figure={formatBirr(collected, locale)} tone="in" />
        <MoneySummaryCard
          label={t("work")}
          figure={formatBirr(work - discounts, locale)}
          sub={t("workSub", { labour: formatBirr(labour, locale), parts: formatBirr(parts, locale) })}
          size="md"
        />
      </div>
      {discounts > 0 ? <p className="text-sm">{t("discounts", { amount: formatBirr(discounts, locale) })}</p> : null}
      {cancelledCount > 0 ? <p className="text-sm">{t("cancelled", { count: cancelledCount, amount: formatBirr(cancelled, locale) })}</p> : null}
      {work > 0 ? <p className="text-sm">{t("labourShare", { pct: Math.round((labour / work) * 100) })}</p> : null}
      {mechanics.length > 0 ? (
        <section className="grid gap-2">
          <h2 className="text-lg font-semibold">{t("byMechanic")}</h2>
          <ListSheet>
            {mechanics.map((m) => (
              <ListRow
                key={m.mechanicId ?? "none"}
                title={m.name ?? t("noMechanic")}
                sub={t("mechanicJobs", { count: m.jobs })}
                right={<span className="num font-semibold">{formatBirr(m.labour, locale)}</span>}
              />
            ))}
          </ListSheet>
        </section>
      ) : null}
      <DataList
        caption={t("title")}
        rows={rows}
        rowKey={(d) => d.day}
        columns={[
          { key: "date", header: t("date"), cell: (d) => formatEthiopianDate(d.day, locale, { withEra: false }) },
          { key: "jobs", header: t("jobs"), num: true, cell: (d) => d.jobsDelivered },
          { key: "labour", header: t("labour"), num: true, cell: (d) => formatBirr(d.labour, locale) },
          { key: "parts", header: t("parts"), num: true, cell: (d) => formatBirr(d.parts, locale) },
          { key: "collected", header: t("collectedColumn"), num: true, cell: (d) => formatBirr(d.collected, locale) },
        ]}
      />
      {profile.role === "owner" ? (
        <section aria-labelledby="export-all" className="grid gap-2 border-t border-border pt-5 md:max-w-md">
          <h2 id="export-all" className="text-lg font-semibold">
            {tx("title")}
          </h2>
          <p className="text-sm text-muted-foreground">{tx("hint")}</p>
          <a href="/reports/export-all" download className={cn(buttonVariants({ variant: "outline", size: "lg" }), "justify-self-start bg-card")}>
            <Download aria-hidden />
            {tx("button")}
          </a>
        </section>
      ) : null}
    </div>
  );
}

function rangeLabel(range: ReportRange, t: (key: string, values?: Record<string, number>) => string) {
  if (range === "today") return t("today");
  if (range === "week") return t("thisWeek");
  if (range === "month") return t("thisMonth");
  return t("lastDays", { days: Number(range) });
}

import Link from "next/link";
import { redirect } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { DataList } from "@/components/galmee/data-list";
import { MoneySummaryCard } from "@/components/galmee/money-summary-card";
import { PrintButton } from "@/components/print-button";
import { buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { Locale } from "@/i18n/config";
import { addisDayRange, buildCommissionSheet, parseShare } from "@/lib/commission-sheet";
import { formatEthiopianDate } from "@/lib/ethiopian-date";
import { formatBirr } from "@/lib/money";
import { addisDay } from "@/lib/service-sticker";
import { REPORT_RANGES, addisToday, parseReportRange, reportRangeDates, type ReportRange } from "@/lib/report-range";
import { cn } from "@/lib/utils";
import { listLabourLines } from "@/server/dal/garage";
import { getSession } from "@/server/dal/session";

/**
 * Mechanic pay sheet (owner and manager): each mechanic's labour lines in the period and, at the
 * share the owner types in, what each one is owed. Printable, so the mechanic can check every line.
 */
export default async function MechanicPayPage({ searchParams }: { searchParams: Promise<{ range?: string; share?: string }> }) {
  const sp = await searchParams;
  const { profile, tenant } = await getSession();
  if (profile.role === "staff") redirect("/");
  const range = sp.range ? parseReportRange(sp.range) : "month";
  const share = parseShare(sp.share);
  const { from, to } = reportRangeDates(range, addisToday());
  const { fromTs, toTs } = addisDayRange(from, to);
  const [lines, t, tr, locale] = await Promise.all([
    listLabourLines(fromTs, toTs),
    getTranslations("pay"),
    getTranslations("reports"),
    getLocale() as Promise<Locale>,
  ]);
  const sheet = buildCommissionSheet(lines, share);
  const totalPay = sheet.reduce((sum, m) => sum + (m.pay ?? 0), 0);
  const birr = (n: number) => formatBirr(n, locale);
  const shareParam = share !== null ? `&share=${share}` : "";
  const periodLabel =
    from === to
      ? formatEthiopianDate(from, locale)
      : tr("period", { from: formatEthiopianDate(from, locale, { withEra: false }), to: formatEthiopianDate(to, locale) });

  return (
    <div className="grid max-w-3xl grid-cols-1 gap-4">
      <div className="grid gap-1">
        <h1 className="text-[1.5625rem] leading-tight font-bold">{t("title")}</h1>
        <p className="hidden font-semibold print:block">{tenant.name}</p>
        <p className="text-sm text-muted-foreground">{periodLabel}</p>
      </div>

      <nav className="flex flex-wrap gap-2 print:hidden" aria-label={tr("range")}>
        {REPORT_RANGES.map((r) => (
          <Link
            key={r}
            href={`/reports/mechanics?range=${r}${shareParam}`}
            aria-current={r === range ? "page" : undefined}
            className={cn(buttonVariants({ variant: r === range ? "default" : "outline" }), r !== range && "bg-card")}
          >
            {rangeLabel(r, tr)}
          </Link>
        ))}
      </nav>

      <form action="/reports/mechanics" className="flex flex-wrap items-end gap-2 print:hidden">
        <input type="hidden" name="range" value={range} />
        <div className="grid gap-1">
          <Label htmlFor="share">{t("shareLabel")}</Label>
          <Input id="share" name="share" inputMode="decimal" defaultValue={share ?? ""} placeholder="30" className="num h-12 w-28 text-lg" />
        </div>
        <button type="submit" className={cn(buttonVariants({ size: "lg" }), "h-12")}>
          {t("apply")}
        </button>
      </form>
      {sp.share && share === null ? <p className="text-sm font-semibold text-warn">{t("badShare")}</p> : null}
      {share === null && sheet.length > 0 ? <p className="text-sm text-muted-foreground print:hidden">{t("noShare")}</p> : null}

      {sheet.length === 0 ? (
        <p className="rounded-md border bg-card p-4">{t("empty")}</p>
      ) : (
        <>
          {share !== null ? <MoneySummaryCard tone="owed" size="md" label={t("totalPay", { pct: share })} figure={birr(totalPay)} /> : null}
          {sheet.map((m) => (
            <section key={m.mechanicId ?? "none"} className="grid min-w-0 gap-2 break-inside-avoid" aria-labelledby={`m-${m.mechanicId ?? "none"}`}>
              <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-b pb-1">
                <h2 id={`m-${m.mechanicId ?? "none"}`} className="text-lg font-semibold">
                  {m.name ?? t("noMechanic")}
                </h2>
                <p className="num text-sm">
                  {t("summary", { count: m.jobs, labour: birr(m.labour) })}
                  {m.pay !== null ? (
                    <>
                      {" · "}
                      <span className="font-bold">{t("toPay", { amount: birr(m.pay) })}</span>
                    </>
                  ) : null}
                </p>
              </div>
              {m.mechanicId === null ? <p className="text-sm text-muted-foreground">{t("noMechanicNote")}</p> : null}
              <DataList
                caption={m.name ?? t("noMechanic")}
                rows={m.lines}
                rowKey={(l) => l.id}
                columns={[
                  { key: "date", header: t("date"), cell: (l) => formatEthiopianDate(addisDay(l.createdAt), locale, { withEra: false }) },
                  { key: "job", header: t("job"), num: true, cell: (l) => l.jobNo },
                  { key: "plate", header: t("plate"), cell: (l) => l.plate },
                  { key: "work", header: t("work"), cell: (l) => l.description },
                  { key: "amount", header: t("amount"), num: true, cell: (l) => birr(l.amount) },
                ]}
              />
            </section>
          ))}
          <div className="print:hidden">
            <PrintButton label={t("print")} />
          </div>
        </>
      )}
    </div>
  );
}

function rangeLabel(range: ReportRange, t: (key: string, values?: Record<string, number>) => string) {
  if (range === "today") return t("today");
  if (range === "week") return t("thisWeek");
  if (range === "month") return t("thisMonth");
  return t("lastDays", { days: Number(range) });
}

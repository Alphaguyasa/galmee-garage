import Link from "next/link";
import { redirect } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { DataList } from "@/components/galmee/data-list";
import { ReportDaysNav } from "@/components/report-days-nav";
import type { Locale } from "@/i18n/config";
import { addisDayRange } from "@/lib/commission-sheet";
import { comebackReport } from "@/lib/comebacks";
import { formatEthiopianDate } from "@/lib/ethiopian-date";
import { addisDay } from "@/lib/service-sticker";
import { addisToday, reportDays } from "@/lib/report-range";
import { listJobsForComebacks } from "@/server/dal/garage";
import { getSession } from "@/server/dal/session";

/**
 * Comebacks (owner and manager): cars that came back within 30 days of a hand-over in the
 * period, closest first, and per mechanic of the earlier job how many of their cars came back.
 */
export default async function ComebacksPage({ searchParams }: { searchParams: Promise<{ range?: string; month?: string }> }) {
  const sp = await searchParams;
  const { profile } = await getSession();
  if (profile.role === "staff") redirect("/");
  const period = reportDays(sp, addisToday(), "month");
  const { from, to } = period;
  const { fromTs, toTs } = addisDayRange(from, to);
  const [jobs, t, tr, tj, locale] = await Promise.all([
    listJobsForComebacks(fromTs, toTs),
    getTranslations("comeback"),
    getTranslations("reports"),
    getTranslations("jobs"),
    getLocale() as Promise<Locale>,
  ]);
  const { comebacks, byMechanic, handedOver } = comebackReport(jobs, fromTs, toTs);
  const day = (iso: string) => formatEthiopianDate(addisDay(iso), locale, { withEra: false });
  const periodLabel =
    from === to
      ? formatEthiopianDate(from, locale)
      : tr("period", { from: formatEthiopianDate(from, locale, { withEra: false }), to: formatEthiopianDate(to, locale) });

  return (
    <div className="grid max-w-3xl grid-cols-1 gap-4">
      <div className="grid gap-1">
        <h1 className="text-[1.5625rem] leading-tight font-bold">{t("title")}</h1>
        <p className="text-sm text-muted-foreground">{periodLabel}</p>
        <p className="text-sm text-muted-foreground">{t("hint")}</p>
      </div>

      <ReportDaysNav path="/reports/comebacks" days={period} />

      {comebacks.length === 0 ? (
        <p className="rounded-md border bg-card p-4">{t("none")}</p>
      ) : (
        <DataList
          caption={t("title")}
          rows={comebacks}
          rowKey={(c) => c.job.id}
          columns={[
            { key: "plate", header: t("plateCol"), cell: (c) => <span className="whitespace-nowrap">{c.job.plate}</span> },
            {
              key: "job",
              header: t("jobCol"),
              cell: (c) => (
                <span className="grid gap-0.5">
                  <Link href={`/jobs/${c.job.id}`} className="underline underline-offset-4">
                    {tj("jobNo", { no: c.job.jobNo })} · {day(c.job.openedAt)}
                  </Link>
                  <span className="break-words text-muted-foreground">{c.job.complaint}</span>
                </span>
              ),
            },
            {
              key: "earlier",
              header: t("earlierCol"),
              cell: (c) => (
                <span className="grid gap-0.5">
                  <Link href={`/jobs/${c.previous.id}`} className="underline underline-offset-4">
                    {tj("jobNo", { no: c.previous.jobNo })}
                  </Link>
                  <span className="break-words text-muted-foreground">
                    {[c.previous.mechanicName, c.previous.workDone || c.previous.complaint].filter(Boolean).join(" · ")}
                  </span>
                </span>
              ),
            },
            { key: "days", header: t("gapCol"), cell: (c) => t("back", { days: c.days }) },
          ]}
        />
      )}

      {handedOver > 0 ? (
        <section className="grid gap-2" aria-labelledby="comeback-mechanics">
          <h2 id="comeback-mechanics" className="text-lg font-semibold">
            {t("mechanic")}
          </h2>
          <p className="text-sm text-muted-foreground">{t("mechanicHint")}</p>
          <DataList
            caption={t("mechanic")}
            rows={byMechanic}
            rowKey={(m) => m.mechanicId ?? "none"}
            columns={[
              { key: "name", header: t("mechanic"), cell: (m) => m.name ?? t("noMechanic") },
              { key: "handed", header: t("handedOver"), num: true, cell: (m) => m.handedOver },
              { key: "back", header: t("comebacks"), num: true, cell: (m) => m.comebacks },
            ]}
          />
        </section>
      ) : null}
    </div>
  );
}

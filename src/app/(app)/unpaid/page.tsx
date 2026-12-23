import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";
import { HandCoins } from "lucide-react";
import { EmptyState } from "@/components/galmee/empty-state";
import { ListSheet } from "@/components/galmee/list-row";
import { MoneySummaryCard } from "@/components/galmee/money-summary-card";
import { JobRow } from "@/components/garage/job-row";
import type { Locale } from "@/i18n/config";
import { AGING_BUCKETS, agingSummary } from "@/lib/debt-aging";
import { formatBirr } from "@/lib/money";
import { formatEthiopianDate } from "@/lib/ethiopian-date";
import { addisToday } from "@/lib/report-range";
import { listJobPayDates, listUnpaidJobs } from "@/server/dal/garage";

export default async function UnpaidPage() {
  const locale = (await getLocale()) as Locale;
  const [t, tMsg, jobs] = await Promise.all([getTranslations("unpaid"), getTranslations("phoneReminders"), listUnpaidJobs()]);
  const aging = agingSummary(jobs, new Date());
  // Pay dates agreed at hand-over; without them the list is the same, only the flags are missing.
  const payDates = await listJobPayDates(jobs.filter((j) => j.status === "delivered").map((j) => j.id)).catch(() => new Map<string, string>());
  const today = addisToday();
  const late = jobs.filter((j) => {
    const due = payDates.get(j.id);
    return due !== undefined && due < today;
  });
  const lateTotal = late.reduce((sum, j) => sum + j.balance, 0);
  const lateLabel = (id: string) => {
    const due = payDates.get(id);
    return due !== undefined && due < today ? formatEthiopianDate(due, locale, { withEra: false }) : undefined;
  };
  return (
    <div className="grid grid-cols-1 gap-4">
      <div className="flex items-baseline justify-between gap-3">
        <h1 className="text-[1.5625rem] leading-tight font-bold">{t("title")}</h1>
        <Link href="/customers" className="font-medium text-primary underline underline-offset-4">{t("customers")}</Link>
      </div>
      {jobs.length === 0 ? (
        <EmptyState icon={HandCoins} message={t("empty")} />
      ) : (
        <>
          <MoneySummaryCard tone="owed" label={t("totalOwed")} figure={formatBirr(aging.total, locale)} />
          <section className="grid gap-2" aria-labelledby="age-title">
            <h2 id="age-title" className="text-lg font-semibold">{t("ageTitle")}</h2>
            <dl className="grid grid-cols-2 gap-2 md:grid-cols-4">
              {AGING_BUCKETS.map((b) => (
                <div key={b} className="rounded-md border bg-card p-3">
                  <dt className="text-sm text-muted-foreground">{t(`age_${b}`)}</dt>
                  <dd className={`num mt-1 text-lg font-bold break-words ${b !== "0_30" && aging.buckets[b].count > 0 ? "text-owed" : ""}`}>
                    {formatBirr(aging.buckets[b].amount, locale)}
                  </dd>
                  <dd className="text-sm text-muted-foreground">{t("ageCount", { count: aging.buckets[b].count })}</dd>
                </div>
              ))}
            </dl>
          </section>
          {late.length > 0 ? (
            <p className="rounded-md border border-urgent/40 bg-urgent/10 p-3 text-sm font-semibold">
              {t("lateSummary", { count: late.length, amount: formatBirr(lateTotal, locale) })}
            </p>
          ) : null}
          <Link href="/messages" className="inline-flex min-h-11 w-fit items-center font-medium text-primary underline underline-offset-4">{tMsg("link")}</Link>
          <p className="text-sm text-muted-foreground">{t("oldestFirst")}</p>
          <ListSheet>
            {aging.rows.map(({ job, days }) => (
              <JobRow key={job.id} job={job} showOwes owedDays={days > 30 ? days : undefined} payDueLate={lateLabel(job.id)} />
            ))}
          </ListSheet>
        </>
      )}
    </div>
  );
}

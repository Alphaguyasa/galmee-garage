import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";
import { Hourglass, Plus, Search, Wrench } from "lucide-react";
import { DEMO_TENANT } from "@/lib/demo";
import { loadDemoDataAction } from "@/actions/garage";
import { ActionForm } from "@/components/garage/action-form";
import { EmptyState } from "@/components/galmee/empty-state";
import { MoneySummaryCard } from "@/components/galmee/money-summary-card";
import { ListRow, ListSheet } from "@/components/galmee/list-row";
import { JobRow } from "@/components/garage/job-row";
import { PaymentReminder } from "@/components/garage/payment-reminder";
import { Plate } from "@/components/garage/plate";
import { buttonVariants } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import type { Locale } from "@/i18n/config";
import { formatEthiopianDate } from "@/lib/ethiopian-date";
import { formatBirr } from "@/lib/money";
import { plateKey } from "@/lib/plate";
import { addisToday } from "@/lib/report-range";
import { shiftDay } from "@/lib/galmee/eth-calendar";
import { saidTime } from "@/lib/galmee/phone-messages";
import { duePromises } from "@/lib/promises";
import { todaySummary } from "@/lib/today-summary";
import { STALE_AFTER_DAYS, buildYardBoard } from "@/lib/yard-board";
import { cn } from "@/lib/utils";
import { dailyReport, getJobByNo, listOpenJobs, searchVehicles } from "@/server/dal/garage";
import { listPromises } from "@/server/dal/promises";
import { getSession } from "@/server/dal/session";
import { plateParam } from "@/server/validation";
import { ThemeSetting } from "@/components/galmee/theme-setting";

export default async function PlatePage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q } = await searchParams;
  const parsed = plateParam.safeParse(q ?? "");
  const query = parsed.success ? parsed.data : "";
  const hasQuery = plateKey(query).length >= 2;
  // A number alone may be the job number written on the paper ticket; look it up next to the plates.
  const jobNo = /^\d{1,7}$/.test(query.trim()) ? Number(query.trim()) : null;
  const [t, tStatus, vehicles, jobs, { tenant, profile }, jobByNo] = await Promise.all([
    getTranslations("jobs"),
    getTranslations("status"),
    hasQuery ? searchVehicles(query) : Promise.resolve([]),
    listOpenJobs(),
    getSession(),
    jobNo !== null ? getJobByNo(jobNo).catch(() => null) : Promise.resolve(null),
  ]);
  const board = buildYardBoard(jobs, new Date());
  // Money figures are for the owner and manager only; a failed report leaves the section out, never the page.
  const showToday = profile.role !== "staff";
  const today = addisToday();
  const [promises, tPromise, days, tToday, locale] = await Promise.all([
    listPromises(shiftDay(today, -90)),
    getTranslations("promise"),
    showToday ? dailyReport(today, today).catch(() => null) : Promise.resolve(null),
    getTranslations("today"),
    getLocale() as Promise<Locale>,
  ]);
  const due = duePromises(jobs, promises, today);
  const summary = days ? todaySummary(days, jobs) : null;

  return (
    <div className="grid grid-cols-1 gap-6">
      <form action="/" className="grid gap-2">
        <Label htmlFor="q" className="text-base font-semibold">
          {t("plateLabel")}
        </Label>
        <div className="flex gap-2">
          <input
            id="q"
            name="q"
            defaultValue={query}
            placeholder={t("platePlaceholder")}
            autoCapitalize="characters"
            autoComplete="off"
            className="num h-14 w-0 min-w-0 flex-1 rounded border-2 border-on-plate bg-plate px-3 text-2xl font-bold tracking-wide text-on-plate outline-none placeholder:text-on-plate/60 focus-visible:ring-[3px] focus-visible:ring-ring/50"
          />
          <button type="submit" aria-label={t("search")} className={cn(buttonVariants({ size: "lg" }), "h-14 w-14 shrink-0 px-0")}>
            <Search aria-hidden className="size-6" />
          </button>
        </div>
      </form>

      {hasQuery ? (
        <section className="grid gap-2" aria-live="polite">
          <h2 className="text-lg font-semibold">{t("results")}</h2>
          {jobByNo ? (
            <div className="grid gap-1">
              <h3 className="text-sm font-semibold text-muted-foreground">{t("jobNo", { no: jobByNo.jobNo })}</h3>
              <ListSheet>
                <JobRow job={jobByNo} />
              </ListSheet>
            </div>
          ) : null}
          {vehicles.length === 0 && jobByNo ? null : vehicles.length === 0 ? (
            <div className="grid gap-3">
              <p>{t("noVehicle", { plate: query.toUpperCase() })}</p>
              <Link href={`/jobs/new?plate=${encodeURIComponent(query)}`} className={buttonVariants({ size: "lg" })}>
                {t("openForPlate", { plate: query.toUpperCase() })}
              </Link>
            </div>
          ) : (
            <ListSheet>
              {vehicles.map((v) => (
                <ListRow
                  key={v.id}
                  href={`/vehicles/${v.id}`}
                  title={<Plate plate={v.plate} />}
                  sub={[[v.make, v.model].filter(Boolean).join(" "), v.ownerName ?? t("noOwner")].filter(Boolean).join(" · ")}
                />
              ))}
            </ListSheet>
          )}
        </section>
      ) : null}

      <section className="grid min-w-0 grid-cols-1 gap-3" aria-labelledby="yard-title">
        <h2 id="yard-title" className="text-lg font-semibold">{t("inYard", { count: board.total })}</h2>
        {board.total === 0 ? (
          <EmptyState icon={Wrench} message={t("emptyYard")} />
        ) : (
          <>
            <nav aria-label={t("yardJump")} className="flex flex-wrap gap-2">
              {board.groups.map((g) => (
                <a
                  key={g.status}
                  href={`#yard-${g.status}`}
                  className="inline-flex min-h-10 items-center gap-1.5 rounded-full border bg-card px-3 text-sm font-medium"
                >
                  {tStatus(g.status)}
                  <span className="num font-bold">{g.entries.length}</span>
                </a>
              ))}
            </nav>
            {board.stale > 0 ? (
              <p className="flex items-start gap-2 text-sm font-semibold text-warn">
                <Hourglass className="mt-0.5 size-4 shrink-0" aria-hidden />
                {t("staleYard", { count: board.stale, days: STALE_AFTER_DAYS })}
              </p>
            ) : null}
            {due.length > 0 ? (
              <section className="grid min-w-0 grid-cols-1 gap-1" aria-labelledby="promised-title">
                <h3 id="promised-title" className="text-base font-semibold">{tPromise("due", { count: due.length })}</h3>
                <ListSheet>
                  {due.map(({ job, promise }) => (
                    <ListRow
                      key={job.id}
                      href={`/jobs/${job.id}`}
                      title={<Plate plate={job.vehicle.plate} />}
                      sub={
                        <>
                          <span className="break-words text-foreground">{job.complaint}</span>
                          <span className="break-words">{job.customer.name} · {tStatus(job.status)}</span>
                        </>
                      }
                      right={
                        <span className={cn("num text-right text-sm font-semibold", promise.on < today && "text-urgent")}>
                          {promise.on < today ? formatEthiopianDate(promise.on, locale, { withEra: false }) : promise.time ? saidTime(promise.time, locale) : tPromise("today")}
                        </span>
                      }
                    />
                  ))}
                </ListSheet>
              </section>
            ) : null}
            {board.groups.map((g) => (
              <section key={g.status} id={`yard-${g.status}`} className="grid min-w-0 scroll-mt-20 grid-cols-1 gap-1" aria-labelledby={`yard-${g.status}-title`}>
                <h3 id={`yard-${g.status}-title`} className="text-base font-semibold">
                  {t("yardGroup", { status: tStatus(g.status), count: g.entries.length })}
                </h3>
                <ListSheet>
                  {g.entries.map((e) => (
                    <JobRow key={e.job.id} job={e.job} staleDays={e.stale ? e.days : undefined} />
                  ))}
                </ListSheet>
              </section>
            ))}
          </>
        )}
      </section>

      {summary ? (
        <section className="grid min-w-0 grid-cols-1 gap-2" aria-labelledby="today-title">
          <h2 id="today-title" className="text-lg font-semibold">{tToday("title")}</h2>
          <MoneySummaryCard
            tone="in"
            size="md"
            label={tToday("collected")}
            figure={formatBirr(summary.collected, locale)}
            sub={tToday("handedOver", { count: summary.handedOver, work: formatBirr(summary.work, locale) })}
          />
          {summary.readyUnpaid.count > 0 ? (
            <MoneySummaryCard
              tone="owed"
              size="md"
              href="#yard-ready"
              label={tToday("readyUnpaid", { count: summary.readyUnpaid.count })}
              figure={formatBirr(summary.readyUnpaid.balance, locale)}
              sub={tToday("readyUnpaidHint")}
            />
          ) : null}
          <details className="rounded-md border bg-card p-3">
            <summary className="flex min-h-10 cursor-pointer items-center font-medium">{tToday("sendTitle")}</summary>
            <p className="pb-2 text-sm text-muted-foreground">{tToday("sendHint")}</p>
            <PaymentReminder
              ns="invoiceShare"
              phone={null}
              text={[
                `${tenant.name} · ${formatEthiopianDate(today, locale)}`,
                tToday("lineCollected", { amount: formatBirr(summary.collected, locale) }),
                tToday("lineHandedOver", { count: summary.handedOver, work: formatBirr(summary.work, locale) }),
                tToday("lineReadyUnpaid", { count: summary.readyUnpaid.count, amount: formatBirr(summary.readyUnpaid.balance, locale) }),
                tToday("lineYard", { count: board.total, stale: board.stale }),
              ].join("\n")}
            />
          </details>
        </section>
      ) : null}

      {jobs.length === 0 && tenant.name === DEMO_TENANT ? (
        <section className="grid gap-2 rounded-md border bg-card p-4">
          <p>{t("emptyDemo")}</p>
          <ActionForm action={loadDemoDataAction} submitLabel={t("loadDemo")} variant="outline" />
        </section>
      ) : null}

      <div className="sticky bottom-20 md:bottom-4">
        <Link href="/jobs/new" className={cn(buttonVariants({ size: "lg" }), "h-12 w-full shadow-md")}>
          <Plus aria-hidden />
          {t("newJob")}
        </Link>
      </div>
      {/* On a phone the header has no room: the screen theme sits at the end of home (the side bar has it on wide screens). */}
      <ThemeSetting className="md:hidden" />
    </div>
  );
}

import Link from "next/link";
import { ChevronLeft, ChevronRight, Warehouse } from "lucide-react";
import { getLocale, getTranslations } from "next-intl/server";
import { bookBayAction, cancelBayBookingAction } from "@/actions/bays";
import { EmptyState } from "@/components/galmee/empty-state";
import { ListRow, ListSheet } from "@/components/galmee/list-row";
import { ActionForm } from "@/components/garage/action-form";
import { SelectField } from "@/components/garage/fields";
import { Plate } from "@/components/garage/plate";
import { buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { Locale } from "@/i18n/config";
import { BAY_LENGTHS, START_TIMES, bayDay, clock, clockLabel, firstFreeStart, freeSpans, minutesOn } from "@/lib/bays";
import { formatEthiopianDate } from "@/lib/ethiopian-date";
import { shiftDay } from "@/lib/galmee/eth-calendar";
import { addisToday } from "@/lib/report-range";
import { cn } from "@/lib/utils";
import { listBayBookings, listBays } from "@/server/dal/bays";
import { listOpenJobs } from "@/server/dal/garage";
import { getSession } from "@/server/dal/session";
import { uuidParam } from "@/server/validation";

/** One day of the garage's lifts and bays: what is booked, what is free, and the form to book. */
export default async function BaysPage({ searchParams }: { searchParams: Promise<{ day?: string; job?: string }> }) {
  const { day: rawDay, job: rawJob } = await searchParams;
  const today = addisToday();
  const day = bayDay(rawDay, today);
  const [{ profile }, bays, bookings, jobs, t, locale] = await Promise.all([
    getSession(),
    listBays(false),
    listBayBookings(day),
    listOpenJobs(),
    getTranslations("bays"),
    getLocale() as Promise<Locale>,
  ]);
  const canManage = profile.role !== "staff";
  const jobId = uuidParam.safeParse(rawJob).success && jobs.some((j) => j.id === rawJob) ? rawJob : undefined;
  const link = (d: string) => `/bays?day=${d}${jobId ? `&job=${jobId}` : ""}`;

  const { from: nowMinutes } = minutesOn(day, new Date().toISOString(), new Date().toISOString());
  const active = bays.filter((b) => b.active);
  // A bay that was switched off stays in view on the days it still has bookings, so nobody turns up to a surprise.
  const shown = bays
    .filter((b) => b.active || bookings.some((k) => k.bayId === b.id))
    .map((bay) => {
      const slots = bookings.filter((k) => k.bayId === bay.id).map((k) => ({ ...k, ...minutesOn(day, k.startsAt, k.endsAt) }));
      return { bay, slots, free: day < today || !bay.active ? [] : freeSpans(slots, nowMinutes) };
    });

  return (
    <div className="grid grid-cols-1 gap-5">
      <header className="grid gap-3">
        <h1 className="text-[1.5625rem] leading-tight font-bold">{t("title")}</h1>
        <nav aria-label={t("dayNav")} className="flex items-center justify-between gap-2 rounded-md border bg-card p-1 md:max-w-md">
          <Link href={link(shiftDay(day, -1))} aria-label={t("prevDay")} className={cn(buttonVariants({ variant: "ghost", size: "lg" }), "px-3")}>
            <ChevronLeft aria-hidden />
          </Link>
          <p className="min-w-0 text-center">
            <span className="block font-semibold">{formatEthiopianDate(day, locale)}</span>
            {day === today ? (
              <span className="text-sm text-muted-foreground">{t("today")}</span>
            ) : (
              <Link href={link(today)} className="inline-flex min-h-6 items-center text-sm underline underline-offset-4">
                {t("toToday")}
              </Link>
            )}
          </p>
          <Link href={link(shiftDay(day, 1))} aria-label={t("nextDay")} className={cn(buttonVariants({ variant: "ghost", size: "lg" }), "px-3")}>
            <ChevronRight aria-hidden />
          </Link>
        </nav>
      </header>

      {shown.length === 0 ? (
        <div className="grid gap-3">
          <EmptyState icon={Warehouse} message={canManage ? t("emptyManager") : t("emptyStaff")} />
          {canManage ? (
            <Link href="/settings#bays" className={cn(buttonVariants({ size: "lg" }), "md:max-w-sm")}>
              {t("addFirst")}
            </Link>
          ) : null}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {shown.map(({ bay, slots, free }) => (
            <section key={bay.id} aria-labelledby={`bay-${bay.id}`} className="grid min-w-0 content-start gap-2">
              <h2 id={`bay-${bay.id}`} className="text-lg font-semibold break-words">
                {bay.name}
                {bay.active ? null : <span className="text-sm font-normal text-muted-foreground"> · {t("off")}</span>}
              </h2>
              {free.length > 0 ? (
                <p className="text-sm">
                  <span className="font-semibold">{t("free")}</span>{" "}
                  <span className="num">{free.map((s) => `${clock(s.from)}–${clock(s.to)}`).join(", ")}</span>
                </p>
              ) : bay.active && day >= today ? (
                <p className="text-sm text-muted-foreground">{t("full")}</p>
              ) : null}
              {slots.length === 0 ? (
                <p className="text-sm text-muted-foreground">{t("nothing")}</p>
              ) : (
                <ListSheet>
                  {slots.map((s) => (
                    <ListRow
                      key={s.id}
                      title={
                        <span className="num">
                          {clockLabel(s.from, locale)} – {clockLabel(s.to, locale)}
                        </span>
                      }
                      sub={
                        <>
                          {s.job ? (
                            <Link href={`/jobs/${s.job.id}`} className="inline-flex min-h-8 flex-wrap items-center gap-2 underline underline-offset-4">
                              <Plate plate={s.job.plate} /> {t("jobNo", { no: s.job.jobNo })}
                            </Link>
                          ) : null}
                          {s.note ? <span className="break-words">{s.note}</span> : null}
                          {Date.parse(s.endsAt) > Date.now() ? (
                            <details>
                              <summary className="inline-flex min-h-10 cursor-pointer items-center underline underline-offset-4">{t("cancel")}</summary>
                              <ActionForm action={cancelBayBookingAction} submitLabel={t("cancelConfirm")} variant="destructive" className="grid gap-2 py-2">
                                <input type="hidden" name="booking" value={s.id} />
                              </ActionForm>
                            </details>
                          ) : null}
                        </>
                      }
                    />
                  ))}
                </ListSheet>
              )}
            </section>
          ))}
        </div>
      )}

      {active.length > 0 && day >= today ? (
        <section id="book" aria-labelledby="book-title" className="grid scroll-mt-20 gap-3 rounded-md border bg-card p-4 md:max-w-md">
          <h2 id="book-title" className="text-lg font-semibold">{t("bookTitle")}</h2>
          <p className="text-sm text-muted-foreground">{t("bookDay", { date: formatEthiopianDate(day, locale) })}</p>
          {/* A new day gets a fresh form, so its first free time is the one offered. */}
          <ActionForm key={day} action={bookBayAction} submitLabel={t("book")} doneLabel={t("booked")}>
            <input type="hidden" name="day" value={day} />
            <SelectField name="bay" label={t("bay")} options={active.map((b) => ({ value: b.id, label: b.name }))} />
            <SelectField
              name="start"
              label={t("start")}
              defaultValue={String(firstFreeStart(shown.map((s) => s.free)))}
              options={START_TIMES.map((m) => ({ value: String(m), label: clockLabel(m, locale) }))}
            />
            <SelectField
              name="length"
              label={t("length")}
              defaultValue="60"
              options={BAY_LENGTHS.map((m) => ({ value: String(m), label: m < 60 ? t("minutes", { n: m }) : t("hours", { n: m / 60 }) }))}
            />
            <SelectField
              name="job"
              label={t("job")}
              defaultValue={jobId ?? ""}
              options={[{ value: "", label: t("noJob") }, ...jobs.map((j) => ({ value: j.id, label: `${j.vehicle.plate} · ${t("jobNo", { no: j.jobNo })}` }))]}
            />
            <div className="grid gap-2">
              <Label htmlFor="note">{t("note")}</Label>
              <Input id="note" name="note" maxLength={120} autoComplete="off" />
            </div>
          </ActionForm>
        </section>
      ) : null}
    </div>
  );
}

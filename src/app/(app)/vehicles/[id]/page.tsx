import Link from "next/link";
import { notFound } from "next/navigation";
import { Printer } from "lucide-react";
import { getLocale, getTranslations } from "next-intl/server";
import { StatusTag } from "@/components/garage/job-row";
import { CorrectVehicle } from "@/components/garage/correct-details";
import { PhotoThumb } from "@/components/garage/photo-thumb";
import { Plate } from "@/components/garage/plate";
import { ServicePlanSection } from "@/components/garage/service-plan";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { Locale } from "@/i18n/config";
import { formatEthiopianDate } from "@/lib/ethiopian-date";
import { formatBirr } from "@/lib/money";
import { addisToday } from "@/lib/report-range";
import { estimateKm } from "@/lib/km-estimate";
import { lastFitted } from "@/lib/last-fitted";
import { getServicePlan, getVehicleHistory } from "@/server/dal/garage";
import { listVisitPhotos, type VisitPhotos } from "@/server/dal/photos";
import { addisDay } from "@/lib/service-sticker";
import { getSession } from "@/server/dal/session";
import { uuidParam } from "@/server/validation";

/** Enough to see how the car came in and how it left; the rest is on the job card. */
const PHOTOS_PER_VISIT = 3;

export default async function VehiclePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!uuidParam.safeParse(id).success) notFound();
  const locale = (await getLocale()) as Locale;
  const [history, plan, { profile }, t, tJob, tJobs, tHistory, tPhotos] = await Promise.all([
    getVehicleHistory(id, locale),
    getServicePlan(id),
    getSession(),
    getTranslations("vehicle"),
    getTranslations("job"),
    getTranslations("jobs"),
    getTranslations("history"),
    getTranslations("photos"),
  ]);
  if (!history) notFound();
  const { vehicle, jobs } = history;
  // The history must open even when the photos cannot be read.
  const photos = await listVisitPhotos(jobs.map((j) => j.id), PHOTOS_PER_VISIT).catch(() => new Map<string, VisitPhotos>());
  const hasOpen = jobs.some((j) => j.status !== "delivered");
  const km = estimateKm(
    jobs.map((j) => ({ at: j.openedAt, km: j.odometerKm })),
    new Date().toISOString(),
  );
  const fitted = lastFitted(jobs.map((j) => ({ status: j.status, openedAt: j.openedAt, deliveredAt: j.deliveredAt, odometerKm: j.odometerKm, parts: j.lines.parts })));
  return (
    <div className="grid grid-cols-1 gap-5">
      <header className="grid gap-2">
        <Plate plate={vehicle.plate} className="justify-self-start text-2xl" />
        <p className="font-medium">
          {[vehicle.make, vehicle.model, vehicle.year].filter(Boolean).join(" ")}
          {vehicle.color ? ` · ${vehicle.color}` : ""}
        </p>
        <p className="text-sm text-muted-foreground">
          {vehicle.customerId && vehicle.ownerName ? (
            <Link href={`/customers/${vehicle.customerId}`} className="underline underline-offset-4">
              {vehicle.ownerName}
            </Link>
          ) : (
            tJobs("noOwner")
          )}
          {vehicle.ownerPhone ? ` · ${vehicle.ownerPhone}` : ""}
        </p>
        {vehicle.notes ? <p className="rounded-md border bg-card p-3 text-sm break-words md:max-w-md">{vehicle.notes}</p> : null}
        <p className="text-sm text-muted-foreground">{t("visits", { count: jobs.length })}</p>
        {km ? (
          <p className="text-sm">
            {t("kmRate", { perMonth: km.kmPerMonth.toLocaleString("en-US"), now: km.kmNow.toLocaleString("en-US") })}{" "}
            <span className="text-muted-foreground">
              {t("kmLast", { km: km.lastKm.toLocaleString("en-US"), date: formatEthiopianDate(addisDay(km.lastAt), locale, { withEra: false }) })}
            </span>
          </p>
        ) : null}
      </header>

      {!hasOpen ? (
        <Link href={`/jobs/new?plate=${encodeURIComponent(vehicle.plate)}`} className={buttonVariants({ size: "lg" })}>
          {tJobs("openForPlate", { plate: vehicle.plate })}
        </Link>
      ) : null}

      {jobs.some((j) => j.status === "delivered") ? (
        <Link href={`/vehicles/${vehicle.id}/history`} className={cn(buttonVariants({ variant: "outline", size: "lg" }), "bg-card md:max-w-sm")}>
          <Printer aria-hidden />
          {tHistory("link")}
        </Link>
      ) : null}

      <ServicePlanSection
        vehicleId={vehicle.id}
        plan={plan}
        canEdit={profile.role === "owner" || profile.role === "manager"}
        locale={locale}
        today={addisToday()}
        kmEstimate={km}
      />

      {profile.role !== "staff" ? (
        <CorrectVehicle vehicle={{ id: vehicle.id, plate: vehicle.plate, make: vehicle.make, model: vehicle.model, year: vehicle.year, color: vehicle.color, notes: vehicle.notes }} />
      ) : null}

      {fitted.length > 0 ? (
        <details className="group rounded-md border bg-card p-3">
          <summary className="flex min-h-10 cursor-pointer items-center font-semibold">{t("fittedTitle", { count: fitted.length })}</summary>
          <p className="pb-2 text-sm text-muted-foreground">{t("fittedHint")}</p>
          <ul className="grid gap-0">
            {fitted.map((p) => (
              <li key={p.name} className="grid gap-0.5 border-t py-2 text-sm">
                <span className="font-medium break-words">{p.name}</span>
                <span className="num text-muted-foreground">
                  {t("fittedLast", { date: formatEthiopianDate(addisDay(p.lastAt), locale, { withEra: false }) })}
                  {p.lastKm != null ? ` · ${t("km", { km: p.lastKm.toLocaleString("en-US") })}` : ""}
                  {p.lastKm != null && km && km.kmNow > p.lastKm ? ` · ${t("fittedKmAgo", { km: (Math.round((km.kmNow - p.lastKm) / 100) * 100).toLocaleString("en-US") })}` : ""}
                  {p.times > 1 ? ` · ${t("fittedTimes", { count: p.times })}` : ""}
                </span>
              </li>
            ))}
          </ul>
        </details>
      ) : null}

      {jobs.length === 0 ? (
        <p className="text-muted-foreground">{t("empty")}</p>
      ) : (
        <ol className="grid gap-3">
          {jobs.map((job) => (
            <li key={job.id} className="grid grid-cols-1 gap-2 rounded-md border bg-card p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="num text-sm text-muted-foreground">
                  {formatEthiopianDate(addisDay(job.openedAt), locale)} · {tJobs("jobNo", { no: job.jobNo })}
                </span>
                <StatusTag status={job.status} />
              </div>
              <Link href={`/jobs/${job.id}`} className="font-semibold underline-offset-4 hover:underline">
                {job.complaint}
              </Link>
              {job.workDone ? <p className="text-sm">{job.workDone}</p> : null}
              {job.lines.parts.length > 0 ? (
                <ul className="grid gap-0.5 text-sm">
                  {job.lines.parts.map((p) => (
                    <li key={p.id} className="flex justify-between gap-2">
                      <span className="min-w-0 break-words">{p.name}</span>
                      <span className="num shrink-0">× {p.qty}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-muted-foreground">{t("noParts")}</p>
              )}
              <VisitPhotoStrip visit={photos.get(job.id)} jobId={job.id} t={tPhotos} />
              <p className="flex flex-wrap justify-between gap-2 text-sm">
                <span className="text-muted-foreground">
                  {job.mechanicName ?? tJobs("noMechanic")}
                  {job.odometerKm != null ? ` · ${t("km", { km: job.odometerKm.toLocaleString("en-US") })}` : ""}
                </span>
                <span className="num font-semibold">
                  {tJob("total")}: {formatBirr(job.total, locale)}
                </span>
              </p>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

function VisitPhotoStrip({ visit, jobId, t }: { visit: VisitPhotos | undefined; jobId: string; t: Awaited<ReturnType<typeof getTranslations<"photos">>> }) {
  if (!visit) return null;
  return (
    <div className="grid gap-1 md:max-w-xl">
      <ul className="grid grid-cols-3 gap-2">
        {visit.shown.map((p, i) => (
          <li key={p.id} className="grid content-start gap-0.5 text-sm">
            <PhotoThumb url={p.url} alt={p.note ? `${t("photoName", { stage: t(p.stage), no: i + 1 })}: ${p.note}` : t("photoName", { stage: t(p.stage), no: i + 1 })} noLink={t("noLink")} />
            <span className="text-muted-foreground">{t(p.stage)}</span>
          </li>
        ))}
      </ul>
      {visit.total > visit.shown.length ? (
        <Link href={`/jobs/${jobId}`} className="inline-flex min-h-11 items-center text-sm underline underline-offset-4">
          {t("allPhotos", { count: visit.total })}
        </Link>
      ) : null}
    </div>
  );
}

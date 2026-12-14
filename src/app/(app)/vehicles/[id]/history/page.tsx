import Link from "next/link";
import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { PrintButton } from "@/components/print-button";
import type { Locale } from "@/i18n/config";
import { formatEthiopianDate } from "@/lib/ethiopian-date";
import { addisToday } from "@/lib/report-range";
import { addisDay } from "@/lib/service-sticker";
import { getVehicleHistory } from "@/server/dal/garage";
import { getSession } from "@/server/dal/session";
import { uuidParam } from "@/server/validation";

/**
 * The car's service history on one printable page, for the owner (to keep, or to show a buyer when
 * selling the car): every handed-over job, oldest first, with date, odometer, work and parts. No
 * prices: what the garage charges stays between the garage and its customer.
 */
export default async function VehicleHistoryPrintPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!uuidParam.safeParse(id).success) notFound();
  const locale = (await getLocale()) as Locale;
  const [history, { tenant }, t] = await Promise.all([getVehicleHistory(id, locale), getSession(), getTranslations("history")]);
  if (!history) notFound();
  const { vehicle } = history;
  const jobs = history.jobs.filter((j) => j.status === "delivered" && j.deliveredAt).reverse();
  const day = (ts: string) => formatEthiopianDate(addisDay(ts), locale);
  const km = (n: number) => n.toLocaleString("en-US");

  return (
    <div className="grid max-w-3xl grid-cols-1 gap-4 print:max-w-none print:text-black">
      <header className="grid gap-1 border-b pb-3">
        <p className="text-sm font-semibold">{tenant.name}</p>
        <h1 className="text-[1.5625rem] leading-tight font-bold">{t("title")}</h1>
        <p className="num text-lg font-bold">{vehicle.plate}</p>
        <p>{[vehicle.make, vehicle.model, vehicle.year].filter(Boolean).join(" ") || null}</p>
        <p className="text-sm text-muted-foreground print:text-black">
          {t("printedOn", { date: formatEthiopianDate(addisToday(), locale), count: jobs.length })}
        </p>
      </header>

      {jobs.length === 0 ? (
        <p className="rounded-md border bg-card p-4">{t("empty")}</p>
      ) : (
        <ol className="grid gap-3">
          {jobs.map((job) => (
            <li key={job.id} className="grid break-inside-avoid gap-1 border-b pb-3">
              <p className="num flex flex-wrap justify-between gap-x-4 text-sm font-semibold">
                <span>{day(job.deliveredAt!)}</span>
                <span>{job.odometerKm != null ? t("odometer", { km: km(job.odometerKm) }) : t("noOdometer")}</span>
              </p>
              <p>{job.workDone || job.complaint}</p>
              {job.lines.parts.length > 0 ? (
                <p className="text-sm">
                  <span className="text-muted-foreground print:text-black">{t("parts")}: </span>
                  {job.lines.parts.map((p) => (p.qty === 1 ? p.name : `${p.name} × ${p.qty}`)).join(", ")}
                </p>
              ) : null}
              {job.lines.labour.length > 0 ? (
                <p className="text-sm">
                  <span className="text-muted-foreground print:text-black">{t("labour")}: </span>
                  {job.lines.labour.map((l) => l.description).join(", ")}
                </p>
              ) : null}
            </li>
          ))}
        </ol>
      )}
      <p className="text-xs text-muted-foreground print:text-black">{t("footer", { garage: tenant.name })}</p>

      <div className="flex flex-wrap items-center gap-3 print:hidden">
        <PrintButton label={t("print")} />
        <Link href={`/vehicles/${vehicle.id}`} className="flex h-12 items-center text-sm text-primary">
          {t("back")}
        </Link>
      </div>
    </div>
  );
}

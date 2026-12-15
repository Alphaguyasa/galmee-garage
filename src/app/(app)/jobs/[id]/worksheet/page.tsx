import Link from "next/link";
import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { PrintButton } from "@/components/print-button";
import type { Locale } from "@/i18n/config";
import { formatEthiopianDate } from "@/lib/ethiopian-date";
import { getJob, getJobLines } from "@/server/dal/garage";
import { getSession } from "@/server/dal/session";
import { uuidParam } from "@/server/validation";

/**
 * The mechanic's work sheet for the bay: car, complaint, work and parts written so far, no prices and no customer
 * phone; blank lines for what was found and done, and the km. Printed on A4.
 */
export default async function WorksheetPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!uuidParam.safeParse(id).success) notFound();
  const locale = (await getLocale()) as Locale;
  const [job, { tenant }, t] = await Promise.all([getJob(id), getSession(), getTranslations("worksheet")]);
  if (!job) notFound();
  const lines = await getJobLines(job.id, locale);
  const car = [job.vehicle.make, job.vehicle.model].filter(Boolean).join(" ");
  const blank = (n: number) => Array.from({ length: n }, (_, i) => <span key={i} aria-hidden className="block h-7 border-b border-dashed border-black/50" />);

  return (
    <div className="grid max-w-xl gap-4">
      <article className="grid gap-3 rounded-md border bg-white p-4 text-black print:border-0 print:p-0">
        <header className="grid gap-0.5 border-b border-black pb-2">
          <p className="font-bold">{tenant.name}</p>
          <h1 className="text-lg font-bold">{t("title", { no: job.jobNo })}</h1>
          <p className="text-sm">{t("opened", { date: formatEthiopianDate(job.openedAt, locale) })}</p>
        </header>
        <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm">
          <dt className="font-semibold">{t("plate")}</dt>
          <dd className="num text-base font-bold">{job.vehicle.plate}</dd>
          {car ? (
            <>
              <dt className="font-semibold">{t("car")}</dt>
              <dd>{car}</dd>
            </>
          ) : null}
          <dt className="font-semibold">{t("km")}</dt>
          <dd className="num">{job.odometerKm !== null ? job.odometerKm.toLocaleString("en-US") : <span className="inline-block h-5 w-28 border-b border-dashed border-black/50" />}</dd>
          <dt className="font-semibold">{t("mechanic")}</dt>
          <dd>{job.mechanicName ?? <span className="inline-block h-5 w-40 border-b border-dashed border-black/50" />}</dd>
        </dl>
        <section className="grid gap-1">
          <h2 className="font-bold">{t("complaint")}</h2>
          <p className="whitespace-pre-wrap break-words">{job.complaint}</p>
        </section>
        <section className="grid gap-1">
          <h2 className="font-bold">{t("work")}</h2>
          {lines.labour.length > 0 ? (
            <ul className="list-disc pl-5 text-sm">
              {lines.labour.map((l) => (
                <li key={l.id} className="break-words">
                  {l.description}
                  {l.mechanicName ? ` (${l.mechanicName})` : ""}
                </li>
              ))}
            </ul>
          ) : null}
          {blank(3)}
        </section>
        <section className="grid gap-1">
          <h2 className="font-bold">{t("parts")}</h2>
          {lines.parts.length > 0 ? (
            <ul className="text-sm">
              {lines.parts.map((p) => (
                <li key={p.id} className="flex justify-between gap-2 break-inside-avoid">
                  <span className="min-w-0 break-words">{p.name}</span>
                  <span className="num shrink-0">× {p.qty}</span>
                </li>
              ))}
            </ul>
          ) : null}
          {blank(2)}
        </section>
        <section className="grid gap-1">
          <h2 className="font-bold">{t("found")}</h2>
          {blank(3)}
        </section>
        <p className="flex items-end gap-2 text-sm">
          {t("doneBy")}
          <span aria-hidden className="inline-block h-6 grow border-b border-dashed border-black/50" />
        </p>
      </article>
      <div className="flex flex-wrap gap-2 print:hidden">
        <PrintButton label={t("print")} />
        <Link href={`/jobs/${job.id}`} className="flex h-12 items-center px-3 text-sm text-primary">
          {t("back")}
        </Link>
      </div>
    </div>
  );
}

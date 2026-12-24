import Link from "next/link";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { PaperLang } from "@/components/garage/paper-lang";
import { PrintButton } from "@/components/print-button";
import { buttonVariants } from "@/components/ui/button";
import { formatEthiopianDate } from "@/lib/ethiopian-date";
import { addisToday } from "@/lib/report-range";
import { addisDay, nextService } from "@/lib/service-sticker";
import { getJob, getServicePlan } from "@/server/dal/garage";
import { getPaperLocale } from "@/lib/paper-locale";
import { getSession } from "@/server/dal/session";
import { uuidParam } from "@/server/validation";

/**
 * The service sticker for the windscreen, printed on the 58 mm printer at hand-over: the next
 * service date and/or km, counted from this job. Needs a service plan on the car.
 */
export default async function ServiceStickerPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!uuidParam.safeParse(id).success) notFound();
  // The paper and its text in the customer's language; what stays on the screen in ours.
  const locale = await getPaperLocale();
  const [job, { tenant, profile }, t, tp] = await Promise.all([getJob(id), getSession(), getTranslations("sticker"), getTranslations({ locale, namespace: "sticker" })]);
  if (!job) notFound();
  const plan = await getServicePlan(job.vehicle.id);
  const from = job.deliveredAt ? addisDay(job.deliveredAt) : addisToday();
  const next = nextService(plan, job.odometerKm, from);
  const km = (n: number) => n.toLocaleString("en-US");

  if (!next) {
    return (
      <div className="grid max-w-md gap-4">
        <h1 className="text-[1.5625rem] leading-tight font-bold">{t("title")}</h1>
        <p>{plan ? t("needOdometer") : t("noPlan", { plate: job.vehicle.plate })}</p>
        {plan ? null : profile.role !== "staff" ? (
          <Link href={`/vehicles/${job.vehicle.id}`} className={buttonVariants({ size: "lg" })}>
            {t("setPlan")}
          </Link>
        ) : (
          <p className="text-sm text-muted-foreground">{t("askOwner")}</p>
        )}
        <Link href={`/jobs/${job.id}`} className="flex h-12 items-center justify-center text-sm text-primary">
          {t("backToJob")}
        </Link>
      </div>
    );
  }

  return (
    <div className="grid max-w-md gap-4">
      <PaperLang lang={locale} />
      <div lang={locale} className="receipt-58 mx-0 grid w-[58mm] max-w-full justify-items-center gap-1 border bg-white p-3 text-center text-black print:border-0 print:p-0">
        <p className="text-base font-bold break-words">{tenant.name}</p>
        <hr className="my-1 w-full border-t border-dashed border-black" />
        <p className="text-sm font-semibold uppercase">{tp("nextService")}</p>
        {next.nextDate ? <p className="num text-xl leading-tight font-bold">{formatEthiopianDate(next.nextDate, locale)}</p> : null}
        {next.nextDate && next.nextKm !== null ? <p className="text-sm">{tp("or")}</p> : null}
        {next.nextKm !== null ? <p className="num text-xl leading-tight font-bold">{tp("atKm", { km: km(next.nextKm) })}</p> : null}
        {next.nextDate && next.nextKm !== null ? <p className="text-xs">{tp("whicheverFirst")}</p> : null}
        <hr className="my-1 w-full border-t border-dashed border-black" />
        <p className="num font-bold">{job.vehicle.plate}</p>
        <p className="num text-xs">
          {job.odometerKm !== null
            ? tp("servicedAtKm", { km: km(job.odometerKm), date: formatEthiopianDate(from, locale) })
            : tp("servicedOn", { date: formatEthiopianDate(from, locale) })}
        </p>
      </div>
      <PrintButton label={t("print")} />
      <Link href={`/jobs/${job.id}`} className="flex h-12 items-center justify-center text-sm text-primary print:hidden">
        {t("backToJob")}
      </Link>
    </div>
  );
}

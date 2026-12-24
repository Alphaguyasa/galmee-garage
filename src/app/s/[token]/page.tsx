import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Check, Phone } from "lucide-react";
import { getLocale, getTranslations } from "next-intl/server";
import { GalmeeMark } from "@/components/galmee/brand";
import { StatusTag } from "@/components/garage/job-row";
import { Plate } from "@/components/garage/plate";
import { buttonVariants } from "@/components/ui/button";
import { isLocale, locales, type Locale } from "@/i18n/config";
import { saidTime } from "@/lib/galmee/phone-messages";
import { LANG_NAMES } from "@/lib/paper-lang";
import { addisDay } from "@/lib/service-sticker";
import { formatEthiopianDate } from "@/lib/ethiopian-date";
import { formatBirr } from "@/lib/money";
import { customerSteps, isStatusToken, showAmountDue } from "@/lib/status-link";
import { cn } from "@/lib/utils";
import { getPublicJobStatus } from "@/server/dal/status-link";

export const dynamic = "force-dynamic";

type Query = Promise<{ l?: string }>;
/** The garage sends the link in the customer's language; without one it is the language of the phone. */
const languageOf = async (query: Query): Promise<Locale> => {
  const { l } = await query;
  return isLocale(l) ? l : ((await getLocale()) as Locale);
};

export async function generateMetadata({ searchParams }: { searchParams: Query }): Promise<Metadata> {
  const t = await getTranslations({ locale: await languageOf(searchParams), namespace: "statusPage" });
  // The link is private to the customer: keep it out of search engines and other sites' logs.
  return { title: t("title"), robots: { index: false, follow: false }, referrer: "no-referrer" };
}


/** Read-only page the garage shares with the customer: where the car is, and what is due once it is ready. */
export default async function StatusPage({ params, searchParams }: { params: Promise<{ token: string }>; searchParams: Query }) {
  const { token } = await params;
  if (!isStatusToken(token)) notFound();
  const locale = await languageOf(searchParams);
  const [job, t, tStatus] = await Promise.all([getPublicJobStatus(token), getTranslations({ locale, namespace: "statusPage" }), getTranslations({ locale, namespace: "status" })]);
  if (!job) notFound();
  const steps = customerSteps(job.status);

  return (
    <main lang={locale} className="mx-auto grid min-h-dvh max-w-md content-start gap-6 px-4 py-6">
      <header className="flex items-center gap-3">
        <GalmeeMark className="size-10 shrink-0" />
        <div className="min-w-0">
          <p className="truncate text-lg font-bold">{job.garageName}</p>
          <p className="text-sm text-muted-foreground">{t("title")}</p>
        </div>
      </header>
      <nav aria-label={LANG_NAMES[locale]} className="flex flex-wrap gap-2 text-sm">
        {locales.map((l) => (
          <a key={l} lang={l} href={`/s/${token}?l=${l}`} aria-current={l === locale ? "true" : undefined} className={cn("inline-flex min-h-11 items-center rounded-md border px-3", l === locale ? "border-foreground font-bold" : "bg-card")}>
            {LANG_NAMES[l]}
          </a>
        ))}
      </nav>

      <section className="grid gap-2 rounded-md border bg-card p-4" aria-labelledby="car">
        <h1 id="car" className="sr-only">{t("car", { plate: job.plate })}</h1>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Plate plate={job.plate} className="text-xl" />
          <StatusTag status={job.status} label={tStatus(job.status)} />
        </div>
        <p className="text-sm text-muted-foreground">
          {t("jobNo", { no: job.jobNo })}
          {job.vehicleLabel ? ` · ${job.vehicleLabel}` : ""}
          {" · "}
          {t("broughtIn", { date: formatEthiopianDate(addisDay(job.openedAt), locale) })}
        </p>
      </section>

      {job.promised ? (
        <p className="num rounded-md border bg-card p-4 font-semibold">
          {t("promised", { date: formatEthiopianDate(job.promised.on, locale, { withEra: false }), time: job.promised.time ? saidTime(job.promised.time, locale) : "" })}
        </p>
      ) : null}

      {steps ? (
        <ol className="grid gap-0" aria-label={t("progress")}>
          {steps.map((step, i) => (
            <li key={step.key} className="flex gap-3">
              <span className="flex flex-col items-center">
                <span
                  className={cn(
                    "flex size-8 shrink-0 items-center justify-center rounded-full border-2",
                    step.state === "done" && "border-foreground bg-foreground text-background",
                    step.state === "current" && "border-on-plate bg-plate text-on-plate",
                    step.state === "todo" && "border-border text-muted-foreground",
                  )}
                  aria-hidden
                >
                  {step.state === "done" ? <Check className="size-4" /> : <span className="num text-sm font-bold">{i + 1}</span>}
                </span>
                {i < steps.length - 1 ? <span className="w-0.5 flex-1 bg-border" aria-hidden /> : null}
              </span>
              <span className={cn("pb-5 pt-1", step.state === "todo" && "text-muted-foreground")}>
                <span className={cn("block", step.state === "current" ? "font-bold" : "font-medium")}>{t(`steps.${step.key}`)}</span>
                {step.state === "current" ? <span className="block text-sm text-muted-foreground">{t(`notes.${step.key}`)}</span> : null}
                {step.key === "ready" && job.readyAt ? (
                  <span className="block text-sm text-muted-foreground">{formatEthiopianDate(addisDay(job.readyAt), locale)}</span>
                ) : null}
                {step.key === "delivered" && job.deliveredAt ? (
                  <span className="block text-sm text-muted-foreground">{formatEthiopianDate(addisDay(job.deliveredAt), locale)}</span>
                ) : null}
                <span className="sr-only"> ({t(`state.${step.state}`)})</span>
              </span>
            </li>
          ))}
        </ol>
      ) : (
        <p className="rounded-md border bg-card p-4">{t("cancelled")}</p>
      )}

      {showAmountDue(job.status, job.balance) ? (
        <section className="grid grid-cols-2 gap-x-6 gap-y-1 rounded-md border bg-card p-4" aria-label={t("amountDue")}>
          <span className="text-muted-foreground">{t("total")}</span>
          <span className="num text-right">{formatBirr(job.total, locale)}</span>
          <span className="font-semibold">{t("amountDue")}</span>
          <span className="num text-right text-lg font-bold">{formatBirr(job.balance, locale)}</span>
        </section>
      ) : null}

      {job.garagePhone ? (
        <a href={`tel:${job.garagePhone}`} className={buttonVariants({ variant: "outline", size: "lg" })}>
          <Phone aria-hidden />
          {t("call", { phone: job.garagePhone })}
        </a>
      ) : null}

      <p className="text-center text-xs text-muted-foreground">{t("footer")}</p>
    </main>
  );
}

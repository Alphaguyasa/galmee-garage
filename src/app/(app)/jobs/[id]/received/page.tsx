import Link from "next/link";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { ReceiptQr } from "@/components/galmee/receipt-qr";
import { PaperLang } from "@/components/garage/paper-lang";
import { PrintButton } from "@/components/print-button";
import { formatEthiopianDate } from "@/lib/ethiopian-date";
import { getJob } from "@/server/dal/garage";
import { getStatusLinkToken } from "@/server/dal/status-link";
import { getPaperLocale } from "@/lib/paper-locale";
import { getSession } from "@/server/dal/session";
import { uuidParam } from "@/server/validation";

/**
 * The paper a customer takes home when the car stays: what was handed in, in what state, and what was asked for.
 * What the garage sees on the car (fuel, scratches, things left inside) is ticked or written by hand, and both sign.
 */
export default async function ReceivedPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!uuidParam.safeParse(id).success) notFound();
  // The paper and its text in the customer's language; what stays on the screen in ours.
  const locale = await getPaperLocale();
  const [job, { tenant }, t, tw, token, h, tr, tWork] = await Promise.all([
    getJob(id),
    getSession(),
    getTranslations({ locale, namespace: "received" }),
    getTranslations({ locale, namespace: "worksheet" }),
    getStatusLinkToken(id),
    headers(),
    getTranslations("received"),
    getTranslations("worksheet"),
  ]);
  if (!job) notFound();
  const car = [job.vehicle.make, job.vehicle.model].filter(Boolean).join(" ");
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "";
  const link = token && host ? `${h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https")}://${host}/s/${token}?l=${locale}` : null;
  const facts: [string, string][] = [
    [tw("plate"), job.vehicle.plate],
    ...(car ? [[tw("car"), car] as [string, string]] : []),
    [t("customer"), [job.customer.name, job.customer.phone].filter(Boolean).join(" · ")],
    [tw("km"), job.odometerKm != null ? job.odometerKm.toLocaleString("en-US") : "…………………"],
  ];
  const box = <span aria-hidden className="inline-block size-4 shrink-0 border border-black" />;

  return (
    <div className="grid max-w-xl gap-4">
      <PaperLang lang={locale} />
      <article lang={locale} className="grid gap-4 rounded-md border bg-white p-4 text-black print:border-0 print:p-0">
        <header className="flex items-start justify-between gap-4 border-b border-black pb-2">
          <div className="grid gap-0.5">
            <p className="font-bold break-words">{tenant.name}</p>
            <h1 className="text-lg font-bold">{t("title", { no: job.jobNo })}</h1>
            <p className="text-sm">{formatEthiopianDate(job.openedAt, locale)}</p>
          </div>
          {link ? (
            <div className="grid max-w-28 shrink-0 gap-1 text-center text-xs">
              <ReceiptQr value={link} size={88} label={t("follow")} />
              {t("follow")}
            </div>
          ) : null}
        </header>
        <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm">
          {facts.map(([label, value]) => (
            <div key={label} className="contents">
              <dt className="font-semibold">{label}</dt>
              <dd className="num break-words">{value}</dd>
            </div>
          ))}
        </dl>
        <section className="grid gap-1">
          <h2 className="text-sm font-bold">{t("asked")}</h2>
          <p className="break-words whitespace-pre-line">{job.complaint}</p>
        </section>
        <section className="grid gap-2 text-sm">
          <h2 className="font-bold">{t("state")}</h2>
          <p className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <span className="font-semibold">{t("fuel")}</span>
            {["0", "¼", "½", "¾", "1"].map((f) => (
              <span key={f} className="inline-flex items-center gap-1.5">
                {box}
                {f}
              </span>
            ))}
          </p>
          <ul className="grid grid-cols-2 gap-x-4 gap-y-2">
            {(["key", "spare", "jack", "radio", "papers", "mats"] as const).map((k) => (
              <li key={k} className="flex items-center gap-2">
                {box}
                {t(`left.${k}`)}
              </li>
            ))}
          </ul>
          <p className="font-semibold">{t("damage")}</p>
          <span aria-hidden className="block h-6 border-b border-dashed border-black/50" />
          <span aria-hidden className="block h-7 border-b border-dashed border-black/50" />
        </section>
        <p className="text-sm">{t("ask")}</p>
        <div className="grid grid-cols-2 gap-8 pt-10 text-sm">
          <p className="border-t border-black pt-1">{t("signCustomer")}</p>
          <p className="border-t border-black pt-1">{t("signGarage")}</p>
        </div>
      </article>
      {link ? null : <p className="text-sm text-muted-foreground print:hidden">{tr("noLink")}</p>}
      <div className="grid gap-2 print:hidden sm:grid-cols-2">
        <PrintButton label={tWork("print")} />
        <Link href={`/jobs/${job.id}`} className="inline-flex min-h-12 items-center justify-center font-medium text-primary underline underline-offset-4">
          {tWork("back")}
        </Link>
      </div>
    </div>
  );
}

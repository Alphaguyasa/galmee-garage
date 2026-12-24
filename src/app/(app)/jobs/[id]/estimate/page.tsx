import Link from "next/link";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { ReceiptPreview, type ReceiptLine } from "@/components/galmee/receipt-preview";
import { PaymentReminder } from "@/components/garage/payment-reminder";
import { PaperLang } from "@/components/garage/paper-lang";
import { PrintButton } from "@/components/print-button";
import { formatEthiopianDate } from "@/lib/ethiopian-date";
import { buildInvoiceMessage } from "@/lib/invoice-message";
import { addisToday } from "@/lib/report-range";
import { formatBirr } from "@/lib/money";
import { getJob, getJobLines } from "@/server/dal/garage";
import { getPaperLocale } from "@/lib/paper-locale";
import { getSession } from "@/server/dal/session";
import { uuidParam } from "@/server/validation";

/** Jobs that are still being worked out with the customer; finished jobs get the invoice instead. */
const ESTIMATE_STATUSES = new Set(["open", "in_progress", "waiting_parts"]);

/**
 * The estimate the customer agrees to before the work goes ahead: the parts and labour on the
 * job so far, the estimated total, any deposit already paid, and a line to sign. Printed on the
 * 80 mm printer or sent as a message; it always shows the job as it stands now.
 */
export default async function JobEstimatePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!uuidParam.safeParse(id).success) notFound();
  // The paper and its text in the customer's language; what stays on the screen in ours.
  const locale = await getPaperLocale();
  const [job, lines, { tenant }, t, te, ts, tj, tEst, tShare] = await Promise.all([
    getJob(id),
    getJobLines(id, locale),
    getSession(),
    getTranslations({ locale, namespace: "job" }),
    getTranslations({ locale, namespace: "estimate" }),
    getTranslations({ locale, namespace: "invoiceShare" }),
    getTranslations("job"),
    getTranslations("estimate"),
    getTranslations("invoiceShare"),
  ]);
  if (!job || !ESTIMATE_STATUSES.has(job.status)) notFound();

  const birr = (n: number) => formatBirr(n, locale);
  const vehicle = [job.vehicle.plate, job.vehicle.make, job.vehicle.model].filter(Boolean).join(" ");
  const odometer = job.odometerKm ? t("invoiceOdometer", { km: job.odometerKm.toLocaleString(locale) }) : null;
  const header: ReceiptLine[] = [
    { name: `${t("invoiceVehicle")}: ${vehicle}`, qty: "", amount: "" },
    { name: `${t("customer")}: ${job.customer.name}`, qty: "", amount: "" },
    ...(odometer ? [{ name: odometer, qty: "", amount: "" }] : []),
    ...(job.complaint ? [{ name: `${te("complaint")}: ${job.complaint}`, qty: "", amount: "" }] : []),
  ];
  const parts = lines.parts.map((p) => ({ name: p.name, qty: p.qty, amount: birr(p.lineTotal) }));
  const labour = lines.labour.map((l) => ({ name: l.description, amount: birr(l.amount) }));
  const section = (label: string, rows: ReceiptLine[]): ReceiptLine[] => (rows.length ? [{ name: label, qty: "", amount: "" }, ...rows] : []);
  const totals = [
    { label: t("partsTotal"), amount: birr(job.partsTotal) },
    { label: t("labourTotal"), amount: birr(job.labourTotal) },
    ...(job.discount > 0 ? [{ label: t("discount"), amount: `− ${birr(job.discount)}` }] : []),
    { label: te("total"), amount: birr(job.total) },
    ...(job.paidTotal > 0
      ? [
          { label: te("deposit"), amount: birr(job.paidTotal) },
          { label: te("toPay"), amount: birr(job.balance) },
        ]
      : []),
  ];
  const title = te("title", { no: job.jobNo });
  const date = formatEthiopianDate(addisToday(), locale);
  const empty = parts.length === 0 && labour.length === 0;
  const message = buildInvoiceMessage({
    garage: tenant.name,
    title,
    date,
    vehicle: `${t("invoiceVehicle")}: ${vehicle}`,
    odometer,
    partsLabel: t("partsTitle"),
    labourLabel: t("labourTitle"),
    parts,
    labour,
    totals,
    moreLines: (count) => ts("moreLines", { count }),
    footer: te("messageFooter"),
  });

  return (
    <div className="grid max-w-md gap-4">
      {empty ? (
        <p role="status" className="rounded-md border border-dashed p-3 text-sm text-muted-foreground print:hidden">
          {tEst("empty")}
        </p>
      ) : null}
      <PaperLang lang={locale} />
      <ReceiptPreview
        className="receipt-80 mx-0 w-[80mm] print:border-0 print:p-0"
        tenantName={tenant.name}
        title={title}
        dateLabel={date}
        lines={[
          ...header,
          ...section(t("partsTitle"), parts.map((p) => ({ name: p.name, qty: `×${p.qty}`, amount: p.amount }))),
          ...section(t("labourTitle"), labour.map((l) => ({ name: l.name, qty: "", amount: l.amount }))),
        ]}
        totals={totals}
        footer={te("footer")}
        extra={
          <div className="grid gap-6">
            <p>{te("agree")}</p>
            <p className="border-b border-black pb-1">{te("signature")}</p>
          </div>
        }
      />
      <PrintButton label={tEst("print")} />
      <section aria-labelledby="estimate-share-title" className="grid gap-2 border-t border-border pt-4 print:hidden">
        <h2 id="estimate-share-title" className="text-base font-semibold">
          {tEst("shareTitle")}
        </h2>
        <p className="text-sm text-muted-foreground">{tShare("hint")}</p>
        <PaymentReminder ns="invoiceShare" phone={job.customer.phone} text={message} />
      </section>
      <Link href={`/jobs/${job.id}`} className="flex h-12 items-center justify-center text-sm text-primary print:hidden">
        {tj("backToJob")}
      </Link>
    </div>
  );
}

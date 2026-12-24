import Link from "next/link";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { ReceiptPreview, type ReceiptLine } from "@/components/galmee/receipt-preview";
import { PaymentReminder } from "@/components/garage/payment-reminder";
import { PaperLang } from "@/components/garage/paper-lang";
import { PrintButton } from "@/components/print-button";
import { formatEthiopianDate } from "@/lib/ethiopian-date";
import { buildInvoiceMessage } from "@/lib/invoice-message";
import { formatBirr } from "@/lib/money";
import { agreed } from "@/lib/approvals";
import { addisDay } from "@/lib/galmee/eth-calendar";
import { listApprovals } from "@/server/dal/approvals";
import { getJob, getJobLines } from "@/server/dal/garage";
import { getPaperLocale } from "@/lib/paper-locale";
import { getSession } from "@/server/dal/session";
import { uuidParam } from "@/server/validation";

/**
 * The job invoice handed over with the keys: an 80 mm slip with every part and
 * labour line, the totals and what is still owed. Open it again from the job
 * card to reprint; it always shows the job as it stands now.
 */
export default async function JobInvoicePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!uuidParam.safeParse(id).success) notFound();
  // The paper and its text in the customer's language; what stays on the screen in ours.
  const locale = await getPaperLocale();
  const [job, lines, { tenant }, t, ts, approvals, ta, tj, tShare] = await Promise.all([
    getJob(id), getJobLines(id, locale), getSession(), getTranslations({ locale, namespace: "job" }), getTranslations({ locale, namespace: "invoiceShare" }), listApprovals(id), getTranslations({ locale, namespace: "approvals" }), getTranslations("job"), getTranslations("invoiceShare"),
  ]);
  if (!job) notFound();

  const birr = (n: number) => formatBirr(n, locale);
  const vehicle = [job.vehicle.plate, job.vehicle.make, job.vehicle.model].filter(Boolean).join(" ");
  const header: ReceiptLine[] = [
    { name: `${t("invoiceVehicle")}: ${vehicle}`, qty: "", amount: "" },
    { name: `${t("customer")}: ${job.customer.name}`, qty: "", amount: "" },
    ...(job.odometerKm ? [{ name: t("invoiceOdometer", { km: job.odometerKm.toLocaleString(locale) }), qty: "", amount: "" }] : []),
  ];
  const parts: ReceiptLine[] = lines.parts.map((p) => ({ name: p.name, qty: `×${p.qty}`, amount: birr(p.lineTotal) }));
  const labour: ReceiptLine[] = lines.labour.map((l) => ({
    name: l.mechanicName ? `${l.description} (${l.mechanicName})` : l.description,
    qty: "",
    amount: birr(l.amount),
  }));
  // No amount column: what is charged stands in the lines above; here is only who agreed to it and when.
  const agreedWork: ReceiptLine[] = agreed(approvals).map((a) => ({
    name: ta("invoiceLine", { body: a.body, amount: birr(a.amount), note: a.note ?? "", date: formatEthiopianDate(addisDay(new Date(a.createdAt)), locale, { withEra: false }) }),
    qty: "",
    amount: "",
  }));
  const section = (label: string, rows: ReceiptLine[]): ReceiptLine[] => (rows.length ? [{ name: label, qty: "", amount: "" }, ...rows] : []);
  const date = formatEthiopianDate(addisDay(new Date(job.deliveredAt ?? job.readyAt ?? job.openedAt)), locale);
  const totals = [
    { label: t("partsTotal"), amount: birr(job.partsTotal) },
    { label: t("labourTotal"), amount: birr(job.labourTotal) },
    ...(job.discount > 0 ? [{ label: t("discount"), amount: `− ${birr(job.discount)}` }] : []),
    { label: t("total"), amount: birr(job.total) },
    { label: t("paid"), amount: birr(job.paidTotal) },
    { label: t("balance"), amount: birr(job.balance) },
  ];
  const footer = job.workDone ? `${t("workDone")}: ${job.workDone}` : t("invoiceFooter");
  const message = buildInvoiceMessage({
    garage: tenant.name,
    title: t("invoiceTitle", { no: job.jobNo }),
    date,
    vehicle: `${t("invoiceVehicle")}: ${vehicle}`,
    odometer: job.odometerKm ? t("invoiceOdometer", { km: job.odometerKm.toLocaleString(locale) }) : null,
    partsLabel: t("partsTitle"),
    labourLabel: t("labourTitle"),
    parts: lines.parts.map((p) => ({ name: p.name, qty: p.qty, amount: birr(p.lineTotal) })),
    labour: labour.map((l) => ({ name: l.name, amount: l.amount })),
    totals,
    moreLines: (count) => ts("moreLines", { count }),
    footer,
  });

  return (
    <div className="grid max-w-md gap-4">
      <PaperLang lang={locale} />
      <ReceiptPreview
        className="receipt-80 mx-0 w-[80mm] print:border-0 print:p-0"
        tenantName={tenant.name}
        title={t("invoiceTitle", { no: job.jobNo })}
        dateLabel={date}
        lines={[...header, ...section(t("partsTitle"), parts), ...section(t("labourTitle"), labour), ...section(ta("invoiceTitle"), agreedWork)]}
        totals={totals}
        footer={footer}
      />
      <PrintButton label={tj("printInvoice")} />
      <section aria-labelledby="invoice-share-title" className="grid gap-2 border-t border-border pt-4 print:hidden">
        <h2 id="invoice-share-title" className="text-base font-semibold">
          {tShare("title")}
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

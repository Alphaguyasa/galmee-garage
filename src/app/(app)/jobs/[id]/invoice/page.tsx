import Link from "next/link";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { ReceiptPreview, type ReceiptLine } from "@/components/galmee/receipt-preview";
import { PaymentReminder } from "@/components/garage/payment-reminder";
import { InvoiceTelegram } from "@/components/garage/invoice-telegram";
import { PaperLang } from "@/components/garage/paper-lang";
import { PrintButton } from "@/components/print-button";
import { formatEthiopianDate } from "@/lib/ethiopian-date";
import { formatBirr } from "@/lib/money";
import { agreed } from "@/lib/approvals";
import { addisDay } from "@/lib/galmee/eth-calendar";
import { listApprovals } from "@/server/dal/approvals";
import { getJob, getJobLines } from "@/server/dal/garage";
import { jobInvoice } from "@/server/job-invoice";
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
  const [job, lines, { tenant }, t, approvals, ta, tj, tShare] = await Promise.all([
    getJob(id), getJobLines(id, locale), getSession(), getTranslations({ locale, namespace: "job" }), listApprovals(id), getTranslations({ locale, namespace: "approvals" }), getTranslations("job"), getTranslations("invoiceShare"),
  ]);
  if (!job) notFound();

  const birr = (n: number) => formatBirr(n, locale);
  const invoice = await jobInvoice(job, lines, tenant.name, locale);
  const header: ReceiptLine[] = [invoice.vehicle, `${t("customer")}: ${job.customer.name}`, ...(invoice.odometer ? [invoice.odometer] : [])].map((name) => ({ name, qty: "", amount: "" }));
  const parts: ReceiptLine[] = lines.parts.map((p) => ({ name: p.name, qty: `×${p.qty}`, amount: birr(p.lineTotal) }));
  const labour: ReceiptLine[] = invoice.labour.map((l) => ({ ...l, qty: "" }));
  // No amount column: what is charged stands in the lines above; here is only who agreed to it and when.
  const agreedWork: ReceiptLine[] = agreed(approvals).map((a) => ({
    name: ta("invoiceLine", { body: a.body, amount: birr(a.amount), note: a.note ?? "", date: formatEthiopianDate(addisDay(new Date(a.createdAt)), locale, { withEra: false }) }),
    qty: "",
    amount: "",
  }));
  const section = (label: string, rows: ReceiptLine[]): ReceiptLine[] => (rows.length ? [{ name: label, qty: "", amount: "" }, ...rows] : []);

  return (
    <div className="grid max-w-md gap-4">
      <PaperLang lang={locale} />
      <ReceiptPreview
        className="receipt-80 mx-0 w-[80mm]"
        tenantName={tenant.name}
        title={invoice.title}
        dateLabel={invoice.date}
        lines={[...header, ...section(t("partsTitle"), parts), ...section(t("labourTitle"), labour), ...section(ta("invoiceTitle"), agreedWork)]}
        totals={invoice.totals}
        footer={invoice.footer}
      />
      <PrintButton label={tj("printInvoice")} />
      <InvoiceTelegram job={job.id} />
      <section aria-labelledby="invoice-share-title" className="grid gap-2 border-t border-border pt-4 print:hidden">
        <h2 id="invoice-share-title" className="text-base font-semibold">
          {tShare("title")}
        </h2>
        <p className="text-sm text-muted-foreground">{tShare("hint")}</p>
        <PaymentReminder ns="invoiceShare" phone={job.customer.phone} text={invoice.message} />
      </section>
      <Link href={`/jobs/${job.id}`} className="flex h-12 items-center justify-center text-sm text-primary print:hidden">
        {tj("backToJob")}
      </Link>
    </div>
  );
}

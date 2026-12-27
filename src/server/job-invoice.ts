import "server-only";
import { getTranslations } from "next-intl/server";
import type { Locale } from "@/i18n/config";
import { formatEthiopianDate } from "@/lib/ethiopian-date";
import { addisDay } from "@/lib/galmee/eth-calendar";
import { buildInvoiceMessage } from "@/lib/invoice-message";
import { formatBirr } from "@/lib/money";
import type { JobDTO, JobLines } from "@/server/dal/garage";

/** What the paper invoice and the same invoice as a message share: day, car, labour lines, totals, last words, and the text itself. */
export async function jobInvoice(job: JobDTO, lines: JobLines, garage: string, locale: Locale) {
  const [t, ts] = await Promise.all([getTranslations({ locale, namespace: "job" }), getTranslations({ locale, namespace: "invoiceShare" })]);
  const birr = (n: number) => formatBirr(n, locale);
  const vehicle = `${t("invoiceVehicle")}: ${[job.vehicle.plate, job.vehicle.make, job.vehicle.model].filter(Boolean).join(" ")}`;
  const odometer = job.odometerKm ? t("invoiceOdometer", { km: job.odometerKm.toLocaleString(locale) }) : null;
  const date = formatEthiopianDate(addisDay(new Date(job.deliveredAt ?? job.readyAt ?? job.openedAt)), locale);
  const title = t("invoiceTitle", { no: job.jobNo });
  const labour = lines.labour.map((l) => ({ name: l.mechanicName ? `${l.description} (${l.mechanicName})` : l.description, amount: birr(l.amount) }));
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
    garage,
    title,
    date,
    vehicle,
    odometer,
    partsLabel: t("partsTitle"),
    labourLabel: t("labourTitle"),
    parts: lines.parts.map((p) => ({ name: p.name, qty: p.qty, amount: birr(p.lineTotal) })),
    labour,
    totals,
    moreLines: (count) => ts("moreLines", { count }),
    footer,
  });
  return { date, title, vehicle, odometer, labour, totals, footer, message };
}

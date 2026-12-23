import { getLocale, getTranslations } from "next-intl/server";
import { moneyBook } from "@/lib/galmee/money-book";
import { addisToday, reportDays } from "@/lib/report-range";
import { addisDay } from "@/lib/service-sticker";
import { buildXlsx } from "@/lib/xlsx";
import { listMoney } from "@/server/dal/cash-day";
import { dailyReport } from "@/server/dal/garage";

const CLOCK = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "Africa/Addis_Ababa" });

/** The days of the report for the accountant: work handed over beside the money that came in, and every payment with its job. */
export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const { from, to } = reportDays({ range: params.get("range"), month: params.get("month") }, addisToday());
  const money = await listMoney(from, to);
  if (!money) return new Response("Forbidden", { status: 403 });
  const [days, locale, t, tJob] = await Promise.all([dailyReport(from, to), getLocale(), getTranslations("reports"), getTranslations("job")]);
  const column = (title: string, pick: (d: (typeof days)[number]) => number) => ({ title, values: new Map(days.map((d) => [d.day, pick(d)])) });
  const sheets = moneyBook(
    locale,
    money.map((p) => ({ day: addisDay(p.at), clock: CLOCK.format(new Date(p.at)), amount: p.amount, method: p.method, reference: p.reference, forWhat: p.jobNo === null ? t("bookOther") : [t("bookJob", { no: p.jobNo }), p.plate].filter(Boolean).join(" · "), by: p.by })),
    (key) => (tJob.has(`methods.${key}`) ? tJob(`methods.${key}`) : key),
    [column(t("bookCars"), (d) => d.jobsDelivered), column(t("bookLabour"), (d) => d.labour), column(t("bookParts"), (d) => d.parts)],
  );
  return new Response(buildXlsx(sheets).buffer as ArrayBuffer, {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="garage-${from}-to-${to}.xlsx"`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

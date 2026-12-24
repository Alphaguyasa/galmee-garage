import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";
import { ChevronLeft, MessageSquareText } from "lucide-react";
import { EmptyState } from "@/components/galmee/empty-state";
import { PaperLang } from "@/components/garage/paper-lang";
import { PhoneMessages } from "@/components/galmee/phone-messages";
import type { Locale } from "@/i18n/config";
import { formatEthiopianDate } from "@/lib/ethiopian-date";
import { saidTime, type PhoneMessageGroup } from "@/lib/galmee/phone-messages";
import { clock, minutesOn } from "@/lib/bays";
import { dayStartUtc, shiftDay } from "@/lib/galmee/eth-calendar";
import { formatBirr } from "@/lib/money";
import { getPaperLocale } from "@/lib/paper-locale";
import { duePromises } from "@/lib/promises";
import { owedByCustomer } from "@/lib/owed-by-customer";
import { platesLine } from "@/lib/payment-reminder";
import { addisToday } from "@/lib/report-range";
import { serviceState } from "@/lib/service-plan";
import { listBayBookings } from "@/server/dal/bays";
import { listOpenJobs, listServicePlans, listUnpaidJobs } from "@/server/dal/garage";
import { listPromises } from "@/server/dal/promises";
import { getSession } from "@/server/dal/session";

/** Everybody the garage should write to today, one tap each from its own phone: cars that are ready, unpaid work, service due. */
export default async function MessagesPage() {
  const today = addisToday();
  const { tenant, userId } = await getSession();
  // What is sent is in the customer's language, the list itself in ours.
  const paper = await getPaperLocale();
  const tomorrow = shiftDay(today, 1);
  const [open, unpaid, plans, booked, promises, t, say, tReady, tRemind, locale] = await Promise.all([
    listOpenJobs(),
    listUnpaidJobs(),
    listServicePlans(),
    listBayBookings(tomorrow),
    listPromises(shiftDay(today, -90)),
    getTranslations("phoneReminders"),
    getTranslations({ locale: paper, namespace: "phoneReminders" }),
    getTranslations({ locale: paper, namespace: "readyMessage" }),
    getTranslations({ locale: paper, namespace: "reminder" }),
    getLocale() as Promise<Locale>,
  ]);
  const birr = (n: number) => formatBirr(n, locale);
  const day = (iso: string) => formatEthiopianDate(addisToday(Date.parse(iso)), locale, { withEra: false });
  // A new week, a new reminder for the same debt.
  const week = `${today.slice(0, 7)}:${Math.floor(Number(today.slice(8)) / 7)}`;

  const groups: PhoneMessageGroup[] = [
    {
      title: t("ready"),
      rows: open
        .filter((j) => j.status === "ready")
        .map((j) => ({
          key: `ready:${j.id}:${j.readyAt ? addisToday(Date.parse(j.readyAt)) : ""}`,
          name: j.customer.name,
          detail: [j.vehicle.plate, j.balance > 0 ? birr(j.balance) : null, j.readyAt ? t("readySince", { date: day(j.readyAt) }) : null].filter(Boolean).join(" · "),
          phone: j.customer.phone,
          text: tReady(j.balance > 0 ? "text" : "textPaid", { garage: tenant.name, name: j.customer.name, plate: j.vehicle.plate, amount: formatBirr(j.balance, paper) }),
        })),
    },
    {
      title: t("notReady"),
      // Whose day has come or passed and who is still waiting: better told than left to call.
      rows: duePromises(open, promises, today).map(({ job: j, promise }) => ({
        key: `promise:${j.id}:${promise.on}:${today}`,
        name: j.customer.name,
        detail: `${j.vehicle.plate} · ${t("promisedFor", { date: formatEthiopianDate(promise.on, locale, { withEra: false }) })}`,
        phone: j.customer.phone,
        text: say("notReadyText", { garage: tenant.name, name: j.customer.name, plate: j.vehicle.plate }),
      })),
    },
    {
      title: t("booked", { date: day(dayStartUtc(tomorrow)) }),
      // Only cars that start on a lift that day and have not come yet; one that already stands in the garage needs no reminder.
      rows: booked
        .filter((b) => b.job && b.job.status === "open" && addisToday(Date.parse(b.startsAt)) === tomorrow)
        .map((b) => {
          const time = clock(minutesOn(tomorrow, b.startsAt, b.endsAt).from);
          return {
            key: `bay:${b.id}:${b.startsAt}`,
            name: b.job!.customer,
            detail: `${b.job!.plate} · ${saidTime(time, locale)}`,
            phone: b.job!.phone,
            text: say("bookedText", { garage: tenant.name, name: b.job!.customer, plate: b.job!.plate, date: formatEthiopianDate(tomorrow, paper, { withEra: false }), time: saidTime(time, paper) }),
          };
        }),
    },
    {
      title: t("unpaid"),
      rows: owedByCustomer(unpaid.filter((j) => j.status === "delivered")).map((c) => ({
        key: `unpaid:${c.id}:${week}`,
        name: c.name,
        detail: `${birr(c.amount)} · ${platesLine(c.plates)} · ${t("since", { date: day(c.since) })}`,
        phone: c.phone,
        text: tRemind("text", { garage: tenant.name, name: c.name, amount: formatBirr(c.amount, paper), plates: platesLine(c.plates) }),
      })),
    },
    {
      title: t("service"),
      rows: plans
        .filter((p) => serviceState(p, today) === "due")
        .map((p) => ({
          key: `service:${p.vehicleId}:${p.nextDate ?? ""}:${p.nextKm ?? ""}`,
          name: p.customerName ?? p.plate,
          detail: [p.plate, p.nextDate ? day(p.nextDate) : null, p.nextKm != null ? `${p.nextKm.toLocaleString("en-US")} km` : null].filter(Boolean).join(" · "),
          phone: p.phone,
          text: say("serviceText", { garage: tenant.name, name: p.customerName ?? "", plate: p.plate }),
        })),
    },
  ].filter((g) => g.rows.length > 0);

  return (
    <div className="grid max-w-2xl grid-cols-1 gap-5">
      <div className="grid gap-1">
        <Link href="/work" className="inline-flex min-h-11 w-fit items-center gap-1 text-sm font-medium text-primary">
          <ChevronLeft className="size-4" aria-hidden />
          {t("back")}
        </Link>
        <h1 className="text-[1.5625rem] leading-tight font-bold">{t("title")}</h1>
      </div>
      {groups.length === 0 ? <EmptyState icon={MessageSquareText} message={t("empty")} /> : (
        <>
          <PaperLang lang={paper} />
          <PhoneMessages groups={groups} scope={`garage:${tenant.id}:${userId}`} today={today} lang={locale} />
        </>
      )}
    </div>
  );
}

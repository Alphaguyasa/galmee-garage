import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";
import { ChevronLeft, MessageSquareText } from "lucide-react";
import { EmptyState } from "@/components/galmee/empty-state";
import { PhoneMessages } from "@/components/galmee/phone-messages";
import type { Locale } from "@/i18n/config";
import { formatEthiopianDate } from "@/lib/ethiopian-date";
import type { PhoneMessageGroup } from "@/lib/galmee/phone-messages";
import { formatBirr } from "@/lib/money";
import { owedByCustomer } from "@/lib/owed-by-customer";
import { platesLine } from "@/lib/payment-reminder";
import { addisToday } from "@/lib/report-range";
import { serviceState } from "@/lib/service-plan";
import { listOpenJobs, listServicePlans, listUnpaidJobs } from "@/server/dal/garage";
import { getSession } from "@/server/dal/session";

/** Everybody the garage should write to today, one tap each from its own phone: cars that are ready, unpaid work, service due. */
export default async function MessagesPage() {
  const today = addisToday();
  const { tenant, userId } = await getSession();
  const [open, unpaid, plans, t, tReady, tRemind, locale] = await Promise.all([
    listOpenJobs(),
    listUnpaidJobs(),
    listServicePlans(),
    getTranslations("phoneReminders"),
    getTranslations("readyMessage"),
    getTranslations("reminder"),
    getLocale() as Promise<Locale>,
  ]);
  const birr = (n: number) => formatBirr(n, locale);
  const day = (iso: string) => formatEthiopianDate(iso.slice(0, 10), locale, { withEra: false });
  // A new week, a new reminder for the same debt.
  const week = `${today.slice(0, 7)}:${Math.floor(Number(today.slice(8)) / 7)}`;

  const groups: PhoneMessageGroup[] = [
    {
      title: t("ready"),
      rows: open
        .filter((j) => j.status === "ready")
        .map((j) => ({
          key: `ready:${j.id}:${j.readyAt?.slice(0, 10) ?? ""}`,
          name: j.customer.name,
          detail: [j.vehicle.plate, j.balance > 0 ? birr(j.balance) : null, j.readyAt ? t("readySince", { date: day(j.readyAt) }) : null].filter(Boolean).join(" · "),
          phone: j.customer.phone,
          text: tReady(j.balance > 0 ? "text" : "textPaid", { garage: tenant.name, name: j.customer.name, plate: j.vehicle.plate, amount: birr(j.balance) }),
        })),
    },
    {
      title: t("unpaid"),
      rows: owedByCustomer(unpaid.filter((j) => j.status === "delivered")).map((c) => ({
        key: `unpaid:${c.id}:${week}`,
        name: c.name,
        detail: `${birr(c.amount)} · ${platesLine(c.plates)} · ${t("since", { date: day(c.since) })}`,
        phone: c.phone,
        text: tRemind("text", { garage: tenant.name, name: c.name, amount: birr(c.amount), plates: platesLine(c.plates) }),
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
          text: t("serviceText", { garage: tenant.name, name: p.customerName ?? "", plate: p.plate }),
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
      {groups.length === 0 ? <EmptyState icon={MessageSquareText} message={t("empty")} /> : <PhoneMessages groups={groups} scope={`garage:${tenant.id}:${userId}`} today={today} lang={locale} />}
    </div>
  );
}

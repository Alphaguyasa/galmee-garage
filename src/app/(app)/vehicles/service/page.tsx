import Link from "next/link";
import { MessageSquareText } from "lucide-react";
import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { Plate } from "@/components/garage/plate";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { SendServiceReminders } from "@/components/garage/send-service-reminders";
import { nextServiceText } from "@/components/garage/service-plan";
import { ServiceStateTag } from "@/components/garage/service-state-tag";
import type { Locale } from "@/i18n/config";
import { formatEthiopianDate } from "@/lib/ethiopian-date";
import { addisToday } from "@/lib/report-range";
import { estimateKm, monthsUntilKm } from "@/lib/km-estimate";
import { smsHref } from "@/lib/payment-reminder";
import { serviceState } from "@/lib/service-plan";
import { listOdometerReadings, listServicePlans } from "@/server/dal/garage";
import { addisDay } from "@/lib/service-sticker";
import { getSession } from "@/server/dal/session";

/** Owner/manager: every car with a service plan, soonest first, and the reminder SMS button. */
export default async function ServiceDuePage() {
  const { profile, tenant } = await getSession();
  if (profile.role !== "owner" && profile.role !== "manager") notFound();
  const [plans, readings, t, locale] = await Promise.all([
    listServicePlans(),
    // Without readings the list still works; only the km estimates are left out.
    listOdometerReadings().catch(() => []),
    getTranslations("service"),
    getLocale() as Promise<Locale>,
  ]);
  const today = addisToday();
  const now = new Date().toISOString();
  const byCar = new Map<string, { at: string; km: number }[]>();
  for (const r of readings) byCar.set(r.vehicleId, [...(byCar.get(r.vehicleId) ?? []), r]);
  const rows = await Promise.all(
    plans.map(async (p) => {
      const km = p.nextKm != null ? estimateKm(byCar.get(p.vehicleId) ?? [], now) : null;
      const kmMonths = km && p.nextKm != null ? monthsUntilKm(p.nextKm, km) : null;
      return { p, state: serviceState(p, today), next: await nextServiceText(p, locale), kmMonths, kmNow: km?.kmNow ?? null };
    }),
  );
  // A car whose estimated km has passed its km service counts as due, even when the date is far off.
  const rank = (r: (typeof rows)[number]) => (r.state === "due" || r.kmMonths === 0 ? 0 : r.state === "soon" || r.kmMonths === 1 ? 1 : r.state === "ok" ? 2 : 3);
  rows.sort((a, b) => rank(a) - rank(b));

  return (
    <div className="grid gap-4">
      <h1 className="text-[1.5625rem] leading-tight font-bold">{t("listTitle")}</h1>
      <p className="text-sm text-muted-foreground">{t("listIntro")}</p>
      {rows.length === 0 ? (
        <p className="text-muted-foreground">{t("listEmpty")}</p>
      ) : (
        <>
          <SendServiceReminders />
          {rows.some((r) => r.kmMonths === 0 && r.state === "ok") ? <p className="text-sm text-muted-foreground">{t("listKmNote")}</p> : null}
          <ul className="grid gap-2">
            {rows.map(({ p, state, next, kmMonths, kmNow }) => (
              <li key={p.vehicleId} className="grid gap-2">
                <Link href={`/vehicles/${p.vehicleId}`} className="grid gap-1.5 rounded-md border bg-card p-3 hover:bg-accent/40">
                  <span className="flex flex-wrap items-center justify-between gap-2">
                    <Plate plate={p.plate} />
                    <ServiceStateTag state={state} />
                  </span>
                  <span className="text-sm text-muted-foreground">
                    {p.customerName ?? ""}
                    {p.phone ? ` · ${p.phone}` : ` · ${t("noPhone")}`}
                  </span>
                  {next ? <span className="text-sm font-semibold">{t("next", { when: next })}</span> : null}
                  {p.nextKm != null && p.currentKm != null ? (
                    <span className="num text-sm text-muted-foreground">{t("nowKm", { km: p.currentKm.toLocaleString("en-US") })}</span>
                  ) : null}
                  {state !== "due" && kmMonths !== null && Number.isFinite(kmMonths) ? (
                    <span className={`text-sm ${kmMonths === 0 ? "font-semibold text-warn" : "text-muted-foreground"}`}>
                      {kmMonths === 0 ? t("kmDueNow") : t("kmInMonths", { months: kmMonths })}
                    </span>
                  ) : null}
                  {p.remindedAt ? (
                    <span className="text-xs text-muted-foreground">{t("reminded", { date: formatEthiopianDate(addisDay(p.remindedAt), locale, { withEra: false }) })}</span>
                  ) : null}
                </Link>
                {kmMonths === 0 && state === "ok" && p.phone && kmNow !== null ? (
                  <a
                    href={smsHref(p.phone, t("kmSms", { garage: tenant.name, name: p.customerName ?? "", plate: p.plate, km: kmNow.toLocaleString("en-US") }))}
                    className={cn(buttonVariants({ variant: "outline", size: "lg" }), "justify-self-start bg-card")}
                  >
                    <MessageSquareText aria-hidden />
                    {t("kmSmsButton")}
                  </a>
                ) : null}
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}

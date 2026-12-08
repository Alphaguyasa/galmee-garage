import Link from "next/link";
import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { Plate } from "@/components/garage/plate";
import { SendServiceReminders } from "@/components/garage/send-service-reminders";
import { nextServiceText } from "@/components/garage/service-plan";
import { ServiceStateTag } from "@/components/garage/service-state-tag";
import type { Locale } from "@/i18n/config";
import { formatEthiopianDate } from "@/lib/ethiopian-date";
import { addisToday } from "@/lib/report-range";
import { serviceState } from "@/lib/service-plan";
import { listServicePlans } from "@/server/dal/garage";
import { getSession } from "@/server/dal/session";

/** Owner/manager: every car with a service plan, soonest first, and the reminder SMS button. */
export default async function ServiceDuePage() {
  const { profile } = await getSession();
  if (profile.role !== "owner" && profile.role !== "manager") notFound();
  const [plans, t, locale] = await Promise.all([listServicePlans(), getTranslations("service"), getLocale() as Promise<Locale>]);
  const today = addisToday();
  const rows = await Promise.all(plans.map(async (p) => ({ p, state: serviceState(p, today), next: await nextServiceText(p, locale) })));
  const rank = { due: 0, soon: 1, ok: 2, unknown: 3 } as const;
  rows.sort((a, b) => rank[a.state] - rank[b.state]);

  return (
    <div className="grid gap-4">
      <h1 className="text-[1.5625rem] leading-tight font-bold">{t("listTitle")}</h1>
      <p className="text-sm text-muted-foreground">{t("listIntro")}</p>
      {rows.length === 0 ? (
        <p className="text-muted-foreground">{t("listEmpty")}</p>
      ) : (
        <>
          <SendServiceReminders />
          <ul className="grid gap-2">
            {rows.map(({ p, state, next }) => (
              <li key={p.vehicleId}>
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
                  {p.remindedAt ? (
                    <span className="text-xs text-muted-foreground">{t("reminded", { date: formatEthiopianDate(p.remindedAt.slice(0, 10), locale, { withEra: false }) })}</span>
                  ) : null}
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}

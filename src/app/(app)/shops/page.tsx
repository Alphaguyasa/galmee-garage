import Link from "next/link";
import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { Truck } from "lucide-react";
import { addShopAction } from "@/actions/shops";
import { EmptyState } from "@/components/galmee/empty-state";
import { ListRow, ListSheet } from "@/components/galmee/list-row";
import { MoneySummaryCard } from "@/components/galmee/money-summary-card";
import { ActionForm } from "@/components/garage/action-form";
import { ShopFields } from "@/components/garage/shop-fields";
import type { Locale } from "@/i18n/config";
import { formatEthiopianDate } from "@/lib/ethiopian-date";
import { shiftDay } from "@/lib/galmee/eth-calendar";
import { formatBirr } from "@/lib/money";
import { addisToday } from "@/lib/report-range";
import { dueState, SOON_DAYS, supplierTotals } from "@/lib/supplier-book";
import { listShops } from "@/server/dal/shops";

/** What the garage owes the shops it buys parts from, whom to pay first on top (owner and managers). */
export default async function ShopsPage() {
  const [t, locale, all] = await Promise.all([getTranslations("shops"), getLocale() as Promise<Locale>, listShops()]);
  if (!all) notFound();
  const today = addisToday();
  const soon = shiftDay(today, SOON_DAYS);
  // A hidden shop shows again as long as money is open between the two.
  const list = all.filter((s) => s.active || s.balance !== 0);
  const totals = supplierTotals(all);
  return (
    <div className="grid max-w-2xl grid-cols-1 gap-5">
      <div className="grid gap-1">
        <Link href="/parts" className="inline-flex min-h-11 w-fit items-center font-medium text-primary underline underline-offset-4">{t("back")}</Link>
        <h1 className="text-[1.5625rem] leading-tight font-bold">{t("title")}</h1>
      </div>
      <MoneySummaryCard tone={totals.owed > 0 ? "owed" : undefined} label={t("owedTo", { count: totals.owedTo })} figure={formatBirr(totals.owed, locale)} sub={totals.ahead > 0 ? t("aheadTotal", { amount: formatBirr(totals.ahead, locale) }) : undefined} />
      {list.length === 0 ? <EmptyState icon={Truck} message={t("emptyHint")} /> : (
        <ListSheet>
          {list.map((s) => {
            const state = dueState(s.balance, s.nextDue, today, soon);
            const day = (d: string) => formatEthiopianDate(d, locale, { withEra: false });
            return (
              <ListRow
                key={s.id}
                href={`/shops/${s.id}`}
                title={s.name}
                sub={state && s.nextDue ? (
                  <span className={state === "late" ? "font-semibold text-owed" : state === "soon" ? "font-semibold text-warn" : undefined}>{t(state === "late" ? "late" : "payBy", { date: day(s.nextDue) })}</span>
                ) : s.balance > 0 && s.openSince ? t("since", { date: day(s.openSince) }) : (s.phone ?? undefined)}
                right={<span className={`num font-bold ${s.balance > 0 ? "text-owed" : ""}`}>{s.balance < 0 ? t("ahead", { amount: formatBirr(-s.balance, locale) }) : formatBirr(s.balance, locale)}</span>}
              />
            );
          })}
        </ListSheet>
      )}
      <details className="rounded-md border bg-card p-4" open={list.length === 0}>
        <summary className="min-h-10 cursor-pointer content-center font-semibold">{t("add")}</summary>
        <ActionForm action={addShopAction} submitLabel={t("save")} doneLabel={t("saved")} className="grid gap-3 pt-2">
          <ShopFields />
        </ActionForm>
      </details>
    </div>
  );
}

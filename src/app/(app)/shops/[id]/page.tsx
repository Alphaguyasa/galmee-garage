import Link from "next/link";
import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { editShopAction, strikeOutShopEntryAction } from "@/actions/shops";
import { MoneySummaryCard } from "@/components/galmee/money-summary-card";
import { ActionForm } from "@/components/garage/action-form";
import { ShopEntryForm } from "@/components/garage/shop-entry-form";
import { ShopFields } from "@/components/garage/shop-fields";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { Locale } from "@/i18n/config";
import { formatEthiopianDate } from "@/lib/ethiopian-date";
import { shiftDay } from "@/lib/galmee/eth-calendar";
import { formatBirr } from "@/lib/money";
import { addisToday } from "@/lib/report-range";
import { dueState, SOON_DAYS, supplierBook } from "@/lib/supplier-book";
import { cn } from "@/lib/utils";
import { getShop } from "@/server/dal/shops";
import { uuidParam } from "@/server/validation";

const SHOWN = 60;

/** The book of one parts shop: what was taken on credit, what was paid, and what is owed after each line. */
export default async function ShopPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ all?: string }> }) {
  const [{ id }, { all }] = await Promise.all([params, searchParams]);
  const shop = uuidParam.safeParse(id).success ? await getShop(id) : null;
  if (!shop) notFound();
  const [t, tMethods, locale] = await Promise.all([getTranslations("shops"), getTranslations("job.methods"), getLocale() as Promise<Locale>]);
  const today = addisToday();
  const state = dueState(shop.balance, shop.nextDue, today, shiftDay(today, SOON_DAYS));
  const birr = (n: number) => formatBirr(n, locale);
  const day = (d: string) => formatEthiopianDate(d, locale, { withEra: false });
  const book = supplierBook(shop.entries);
  const shown = all === "1" ? book : book.slice(0, SHOWN);
  const box = "rounded-md border bg-card p-4";
  const summary = "min-h-10 cursor-pointer content-center font-semibold";
  return (
    <div className="grid max-w-2xl grid-cols-1 gap-4">
      <div className="grid gap-1">
        <Link href="/shops" className="inline-flex min-h-11 w-fit items-center font-medium text-primary underline underline-offset-4">{t("title")}</Link>
        <h1 className="text-[1.5625rem] leading-tight font-bold break-words">{shop.name}</h1>
        {shop.phone ? <a href={`tel:${shop.phone}`} className="num inline-flex min-h-11 w-fit items-center underline underline-offset-4">{shop.phone}</a> : null}
        {shop.note ? <p className="text-sm break-words text-muted-foreground">{shop.note}</p> : null}
      </div>
      <MoneySummaryCard
        tone={shop.balance > 0 ? "owed" : undefined}
        label={t(shop.balance < 0 ? "aheadNow" : "owedNow")}
        figure={birr(Math.abs(shop.balance))}
        sub={state && shop.nextDue ? t(state === "late" ? "late" : "payBy", { date: day(shop.nextDue) }) : undefined}
      />
      <details className={box}>
        <summary className={summary}>{t("bill")}</summary>
        <ShopEntryForm shop={shop.id} name={shop.name} kind="bill" owed={shop.balance} today={today} key={`b${shop.entries.length}`} />
      </details>
      <details className={box}>
        <summary className={summary}>{t("payment")}</summary>
        <ShopEntryForm shop={shop.id} name={shop.name} kind="payment" owed={shop.balance} today={today} key={`p${shop.entries.length}`} />
      </details>
      <section className="grid gap-2" aria-labelledby="book">
        <h2 id="book" className="text-lg font-semibold">{t("book")}</h2>
        {shown.length === 0 ? <p className="text-muted-foreground">{t("bookEmpty")}</p> : (
          <ul className="divide-y rounded-md border bg-card">
            {shown.map((e) => {
              const out = e.after === null;
              return (
                <li key={e.id} className="grid gap-1 p-3">
                  <div className={cn("flex items-start justify-between gap-3", out && "text-muted-foreground")}>
                    <div className="grid min-w-0 gap-0.5">
                      <p className={cn("font-semibold", out && "line-through")}>{t(e.kind)}</p>
                      <p className="num text-sm text-muted-foreground">{[day(e.day), e.method && tMethods.has(e.method) ? tMethods(e.method) : null].filter(Boolean).join(" · ")}</p>
                      {e.dueDay && !out ? <p className="num text-sm text-muted-foreground">{t("payBy", { date: day(e.dueDay) })}</p> : null}
                      {e.note ? <p className="text-sm break-words">{e.note}</p> : null}
                    </div>
                    <div className="grid shrink-0 justify-items-end gap-0.5">
                      <span className={cn("num font-bold", out ? "line-through" : e.kind === "bill" ? "text-owed" : "text-money-in")}>{e.kind === "bill" ? "+" : "−"}{birr(e.amount)}</span>
                      {e.after === null ? null : <span className="num text-sm text-muted-foreground">{e.after < 0 ? t("ahead", { amount: birr(-e.after) }) : t("after", { amount: birr(e.after) })}</span>}
                    </div>
                  </div>
                  {e.voidReason !== null ? <p className="text-sm break-words">{t("struckOut", { reason: e.voidReason })}</p> : (
                    <details>
                      <summary className="inline-flex min-h-11 cursor-pointer items-center text-sm text-muted-foreground underline underline-offset-4">
                        {t("mistake")}
                        <span className="sr-only"> ({birr(e.amount)})</span>
                      </summary>
                      <p className="text-sm">{t("strikeOutHint")}</p>
                      <ActionForm action={strikeOutShopEntryAction} submitLabel={t("strikeOut")} variant="destructive" className="grid gap-3 pt-2">
                        <input type="hidden" name="entry" value={e.id} />
                        <div className="grid gap-2">
                          <Label htmlFor={`why-${e.id}`}>{t("reason")}</Label>
                          <Input id={`why-${e.id}`} name="reason" required minLength={3} maxLength={200} autoComplete="off" />
                        </div>
                      </ActionForm>
                    </details>
                  )}
                </li>
              );
            })}
          </ul>
        )}
        {shown.length < book.length ? <Link href={`/shops/${shop.id}?all=1`} scroll={false} className="inline-flex min-h-11 w-fit items-center font-medium underline underline-offset-4">{t("showAll", { count: book.length })}</Link> : null}
      </section>
      <details className={box}>
        <summary className={summary}>{t("edit")}</summary>
        <ActionForm key={`${shop.name}|${shop.phone}|${shop.note}|${shop.active}`} action={editShopAction} submitLabel={t("save")} doneLabel={t("saved")} variant="outline" className="grid gap-3 pt-2">
          <input type="hidden" name="shop" value={shop.id} />
          <ShopFields shop={shop} />
          <label className="flex min-h-12 cursor-pointer items-center gap-3">
            <input type="checkbox" name="hidden" defaultChecked={!shop.active} className="size-6 shrink-0 accent-primary" />
            {t("hide")}
          </label>
        </ActionForm>
      </details>
    </div>
  );
}

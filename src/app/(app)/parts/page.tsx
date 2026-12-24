import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";
import { CalendarClock, ClipboardCheck, FileUp, TriangleAlert, Truck } from "lucide-react";
import { addItemAction } from "@/actions/garage";
import { StatusBadge } from "@/components/galmee/status-badge";
import { ActionForm } from "@/components/garage/action-form";
import { PaymentReminder } from "@/components/garage/payment-reminder";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { Locale } from "@/i18n/config";
import { buyListText } from "@/lib/buy-list";
import { dueCounts, supplierTotals } from "@/lib/supplier-book";
import { addisToday } from "@/lib/report-range";
import { formatBirr } from "@/lib/money";
import { listParts, partStockForecasts } from "@/server/dal/garage";
import { listShops } from "@/server/dal/shops";
import { getSession } from "@/server/dal/session";
import { cn } from "@/lib/utils";
import { z } from "zod";

/** Rows on one screen; "show more" adds as many again. */
const ROWS = 100;

const searchSchema = z.string().trim().max(60);

export default async function PartsPage({ searchParams }: { searchParams: Promise<{ q?: string; low?: string; off?: string; show?: string }> }) {
  const { q, low: lowParam, off: offParam, show: rawShow } = await searchParams;
  const offOnly = offParam === "1";
  const lowOnly = !offOnly && lowParam === "1";
  const show = z.coerce.number().int().min(ROWS).max(10_000).safeParse(rawShow).data ?? ROWS;
  const query = searchSchema.safeParse(q ?? "").data ?? "";
  const locale = (await getLocale()) as Locale;
  const [t, tImport, tBuy, allParts, { profile, tenant }] = await Promise.all([
    getTranslations("partsPage"),
    getTranslations("partImport"),
    getTranslations("buyList"),
    listParts(locale, query, !offOnly),
    getSession(),
  ]);
  const canManage = profile.role !== "staff";
  // Null for staff, and while the database does not know the shops yet.
  const [shops, tShops] = await Promise.all([listShops(), getTranslations("shops")]);
  const today = addisToday();
  const lateShops = shops ? dueCounts(shops, today, today).late : 0;
  const forecasts = offOnly ? {} : await partStockForecasts(allParts);
  const isLow = (p: { onHand: number; reorderLevel: number }) => !offOnly && p.onHand <= p.reorderLevel;
  const needsBuying = (p: { id: string; onHand: number; reorderLevel: number }) => isLow(p) || p.id in forecasts;
  const lowCount = allParts.filter(needsBuying).length;
  // The reorder list puts what runs out soonest first, then the biggest shortfall.
  const parts = lowOnly
    ? allParts
        .filter(needsBuying)
        .sort(
          (a, b) =>
            (forecasts[a.id]?.days ?? Infinity) - (forecasts[b.id]?.days ?? Infinity) ||
            a.onHand - a.reorderLevel - (b.onHand - b.reorderLevel),
        )
    : allParts;
  const buyText = lowOnly
    ? buyListText(parts.map((p) => ({ ...p, perDay: forecasts[p.id]?.perDay })), {
        heading: tBuy("heading", { garage: tenant.name }),
        closing: tBuy("closing"),
        more: (count) => tBuy("more", { count }),
      })
    : "";
  const filterHref = (lowView: boolean, rows?: number) => {
    const params = new URLSearchParams();
    if (query) params.set("q", query);
    if (lowView) params.set("low", "1");
    if (offOnly && rows) params.set("off", "1");
    if (rows) params.set("show", String(rows));
    const qs = params.toString();
    return qs ? `/parts?${qs}` : "/parts";
  };

  return (
    <div className="grid grid-cols-1 gap-4">
      <h1 className="text-[1.5625rem] leading-tight font-bold">{t("title")}</h1>
      {shops && !offOnly && !lowOnly ? (
        <Link href="/shops" prefetch={false} className={cn("inline-flex min-h-11 w-fit items-center gap-2 font-medium underline underline-offset-4", lateShops > 0 && "text-owed")}>
          <Truck className="size-5 shrink-0" aria-hidden />
          {t("shopsLink", { amount: formatBirr(supplierTotals(shops).owed, locale) })}
          {lateShops > 0 ? ` · ${tShops("lateCount", { count: lateShops })}` : ""}
        </Link>
      ) : null}
      <form action="/parts" className="flex items-end gap-2">
        {offOnly ? <input type="hidden" name="off" value="1" /> : null}
        <div className="grid min-w-0 flex-1 gap-2">
          <Label htmlFor="q">{t("search")}</Label>
          <Input id="q" name="q" defaultValue={query} placeholder={t("searchPlaceholder")} autoComplete="off" />
        </div>
        <Button type="submit" size="lg">{t("searchAction")}</Button>
      </form>

      {offOnly ? (
        <p className="text-sm">
          {t("offHint")}{" "}
          <Link href="/parts" className="inline-flex min-h-6 items-center underline underline-offset-4">
            {t("offBack")}
          </Link>
        </p>
      ) : (
      <nav className="flex flex-wrap gap-2" aria-label={t("filter")}>
        <Link
          href={filterHref(false)}
          aria-current={!lowOnly ? "page" : undefined}
          className={cn(buttonVariants({ variant: lowOnly ? "outline" : "default" }), lowOnly && "bg-card")}
        >
          {t("all", { count: allParts.length })}
        </Link>
        <Link
          href={filterHref(true)}
          aria-current={lowOnly ? "page" : undefined}
          className={cn(buttonVariants({ variant: lowOnly ? "default" : "outline" }), !lowOnly && "bg-card")}
        >
          {t("lowFilter", { count: lowCount })}
        </Link>
      </nav>
      )}

      {parts.length === 0 ? (
        <p className="text-muted-foreground">{offOnly ? t("offNone") : lowOnly ? t("noneLow") : query ? t("noMatch") : t("empty")}</p>
      ) : (
        <ul>
          {parts.slice(0, show).map((p) => {
            const low = isLow(p);
            const forecast = forecasts[p.id];
            return (
              <li key={p.id} className="grid gap-1 border-b py-3">
                <div className="flex items-baseline justify-between gap-3">
                  <Link href={`/parts/${p.id}`} className="min-w-0 py-1 font-medium break-words underline underline-offset-4">
                    {p.name}
                  </Link>
                  <span className="num shrink-0">{formatBirr(p.price, locale)}</span>
                </div>
                <p className="num flex flex-wrap items-center justify-between gap-2 text-sm text-muted-foreground">
                  <span>{p.sku ?? "—"}</span>
                  <span className={low ? "font-semibold text-foreground" : ""}>
                    {t("onHand")}: {p.onHand} {p.unit}
                    {low ? ` · ${t("reorderAt", { level: p.reorderLevel })}` : ""}
                  </span>
                  {low ? (
                    <StatusBadge tone="warn" icon={TriangleAlert}>
                      {t("low")}
                    </StatusBadge>
                  ) : null}
                </p>
                {forecast ? (
                  <p className="grid gap-0.5 text-sm">
                    <span className="flex items-center gap-1.5 font-semibold text-warn">
                      <CalendarClock aria-hidden className="size-4 shrink-0" />
                      {t("runsOut", { days: forecast.days })}
                    </span>
                    <span className="text-muted-foreground">
                      {t("runsOutBecause", { onHand: forecast.onHand, perDay: (Math.round(forecast.perDay * 10) / 10).toString() })}
                    </span>
                  </p>
                ) : null}
              </li>
            );
          })}
        </ul>
      )}
      {parts.length > show ? (
        <Link href={filterHref(lowOnly, show + ROWS)} scroll={false} className={cn(buttonVariants({ variant: "outline", size: "lg" }), "bg-card md:max-w-sm")}>
          {t("showMore", { count: parts.length - show })}
        </Link>
      ) : null}

      {lowOnly && parts.length > 0 ? (
        <section aria-labelledby="buy-title" className="grid gap-2 rounded-md border bg-card p-4 md:max-w-md">
          <h2 id="buy-title" className="text-lg font-semibold">{tBuy("title")}</h2>
          <p className="text-sm text-muted-foreground">{tBuy("hint")}</p>
          <PaymentReminder key={buyText} ns="buyList" phone={null} text={buyText} editable />
        </section>
      ) : null}

      {canManage && !offOnly ? (
        <Link href="/parts?off=1" className="inline-flex min-h-11 items-center justify-self-start text-sm underline underline-offset-4">
          {t("offLink")}
        </Link>
      ) : null}

      {canManage && !offOnly ? (
        <section className="grid gap-3">
          <h2 className="text-lg font-semibold">{t("addTitle")}</h2>
          <ActionForm action={addItemAction} submitLabel={t("addAction")} doneLabel={t("added")}>
            <div className="grid gap-2">
              <Label htmlFor="name">{t("name")}</Label>
              <Input id="name" name="name" required maxLength={120} autoComplete="off" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="grid gap-2">
                <Label htmlFor="sku">{t("sku")}</Label>
                <Input id="sku" name="sku" maxLength={40} autoComplete="off" />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="unit">{t("unit")}</Label>
                <Input id="unit" name="unit" defaultValue={t("unitDefault")} required maxLength={12} />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="price">{t("price")}</Label>
                <Input id="price" name="price" inputMode="decimal" required />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="cost">{t("cost")}</Label>
                <Input id="cost" name="cost" inputMode="decimal" required defaultValue="0" />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="reorder">{t("reorder")}</Label>
                <Input id="reorder" name="reorder" inputMode="decimal" required defaultValue="0" />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="openingQty">{t("opening")}</Label>
                <Input id="openingQty" name="openingQty" inputMode="decimal" />
              </div>
            </div>
          </ActionForm>
          <Link
            href="/parts/count"
            className={cn(buttonVariants({ variant: "outline", size: "lg" }), "h-auto min-h-12 justify-start bg-card py-3 text-left whitespace-normal")}
          >
            <ClipboardCheck aria-hidden />
            {t("countLink")}
          </Link>
          <Link
            href="/parts/import"
            className={cn(buttonVariants({ variant: "outline", size: "lg" }), "h-auto min-h-12 justify-start bg-card py-3 text-left whitespace-normal")}
          >
            <FileUp aria-hidden />
            {tImport("link")}
          </Link>
        </section>
      ) : (
        <p className="text-sm text-muted-foreground">{t("addManagerOnly")}</p>
      )}
    </div>
  );
}

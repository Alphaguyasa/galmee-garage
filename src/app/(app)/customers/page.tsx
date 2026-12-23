import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";
import { FileText } from "lucide-react";
import { z } from "zod";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { Locale } from "@/i18n/config";
import { proformaStrings } from "@/lib/galmee/proforma";
import { formatBirr } from "@/lib/money";
import { cn } from "@/lib/utils";
import { listCustomers } from "@/server/dal/garage";

const searchSchema = z.string().trim().max(60);

export default async function CustomersPage({ searchParams }: { searchParams: Promise<{ q?: string; owing?: string; all?: string }> }) {
  const { q, owing, all } = await searchParams;
  const query = searchSchema.safeParse(q ?? "").data ?? "";
  const owingOnly = owing === "1";
  const locale = (await getLocale()) as Locale;
  const [t, { customers, more }] = await Promise.all([getTranslations("customers"), listCustomers(query, { owingOnly, all: all === "1" })]);
  const owedTotal = customers.reduce((sum, c) => sum + Math.max(0, c.balance), 0);
  const filterHref = (owingView: boolean) => {
    const params = new URLSearchParams();
    if (query) params.set("q", query);
    if (owingView) params.set("owing", "1");
    const qs = params.toString();
    return qs ? `/customers?${qs}` : "/customers";
  };
  return (
    <div className="grid grid-cols-1 gap-4">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
        <h1 className="text-[1.5625rem] leading-tight font-bold">{t("title")}</h1>
        <Link href="/proforma" prefetch={false} className="inline-flex min-h-11 items-center gap-2 text-primary underline-offset-4 hover:underline">
          <FileText className="size-4 shrink-0" aria-hidden />
          {proformaStrings(locale).title}
        </Link>
      </div>
      <form action="/customers" className="flex items-end gap-2">
        {owingOnly ? <input type="hidden" name="owing" value="1" /> : null}
        <div className="grid min-w-0 flex-1 gap-2">
          <Label htmlFor="q">{t("search")}</Label>
          <Input id="q" name="q" defaultValue={query} autoComplete="off" />
        </div>
        <Button type="submit" size="lg">{t("searchAction")}</Button>
      </form>
      <nav className="flex flex-wrap gap-2" aria-label={t("filter")}>
        <Link href={filterHref(false)} aria-current={!owingOnly ? "page" : undefined} className={cn(buttonVariants({ variant: owingOnly ? "outline" : "default" }), owingOnly && "bg-card")}>
          {t("filterAll")}
        </Link>
        <Link href={filterHref(true)} aria-current={owingOnly ? "page" : undefined} className={cn(buttonVariants({ variant: owingOnly ? "default" : "outline" }), !owingOnly && "bg-card")}>
          {t("filterOwing")}
        </Link>
      </nav>
      {owingOnly && customers.length > 0 ? (
        <p className="text-sm font-semibold">{t("owingSummary", { count: customers.length, amount: formatBirr(owedTotal, locale) })}</p>
      ) : null}
      {customers.length === 0 ? (
        <p className="text-muted-foreground">{owingOnly ? t("noneOwing") : query ? t("noMatch") : t("empty")}</p>
      ) : (
        <ul>
          {customers.map((c) => (
            <li key={c.id}>
              <Link href={`/customers/${c.id}`} className="flex items-baseline justify-between gap-3 border-b py-3 hover:bg-accent/40">
                <span className="min-w-0">
                  <span className="block truncate font-medium">{c.name}</span>
                  <span className="num text-sm text-muted-foreground">{c.phone}</span>
                </span>
                {c.balance > 0 ? <span className="num shrink-0 font-semibold text-destructive">{t("owes", { amount: formatBirr(c.balance, locale) })}</span> : null}
              </Link>
            </li>
          ))}
        </ul>
      )}
      {more ? (
        <p className="text-sm text-muted-foreground">
          {t("firstOnly", { count: customers.length })}{" "}
          <Link href={`/customers?${new URLSearchParams({ ...(query ? { q: query } : {}), all: "1" })}`} prefetch={false} scroll={false} className="inline-flex min-h-11 items-center font-medium text-primary underline underline-offset-4">{t("showAll")}</Link>
        </p>
      ) : null}
    </div>
  );
}

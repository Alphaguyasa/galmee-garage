import Link from "next/link";
import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { EthDayField } from "@/components/galmee/eth-day-field";
import { PrintButton } from "@/components/print-button";
import { Button, buttonVariants } from "@/components/ui/button";
import type { Locale } from "@/i18n/config";
import { accountPeriod } from "@/lib/account";
import { formatEthiopianDate } from "@/lib/ethiopian-date";
import { formatBirr } from "@/lib/money";
import { addisToday, currentEthiopianMonth, ethiopianMonthDates, shiftEthiopianMonth } from "@/lib/report-range";
import { cn } from "@/lib/utils";
import { getAccount } from "@/server/dal/account";
import { getCustomerDetail } from "@/server/dal/garage";
import { getSession } from "@/server/dal/session";
import { dayParam, uuidParam } from "@/server/validation";

/** Statement of account on A4: the paper a company with several cars asks for before it pays the month. */
export default async function CustomerStatementPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ from?: string; to?: string }> }) {
  const [{ id }, query] = await Promise.all([params, searchParams]);
  if (!uuidParam.safeParse(id).success) notFound();
  const today = addisToday();
  const pick = (v: string | undefined) => dayParam.safeParse(v).data ?? "";
  let from = pick(query.from);
  let to = pick(query.to);
  if (from && to && to < from) [from, to] = [to, from];

  const [detail, account, { tenant }, t, tMethods, tJobs, locale] = await Promise.all([
    getCustomerDetail(id), getAccount(id), getSession(), getTranslations("account"), getTranslations("job.methods"), getTranslations("jobs"), getLocale() as Promise<Locale>,
  ]);
  if (!detail) notFound();
  const { customer } = detail;
  const addisDay = (at: string) => addisToday(Date.parse(at));
  const period = accountPeriod(account, from, to, addisDay);
  const birr = (n: number) => formatBirr(n, locale);
  const eth = (d: string) => formatEthiopianDate(d, locale, { withEra: false });
  const months = [0, -1].flatMap((delta) => {
    const range = ethiopianMonthDates(shiftEthiopianMonth(currentEthiopianMonth(today), delta), today);
    return range ? [{ delta, ...range }] : [];
  });
  const href = (f: string, u: string) => {
    const s = new URLSearchParams({ ...(f ? { from: f } : {}), ...(u ? { to: u } : {}) }).toString();
    return `/customers/${id}/statement${s ? `?${s}` : ""}`;
  };
  const periodLabel = from || to ? t("period", { from: from ? eth(from) : t("start"), to: eth(to || today) }) : t("allTime");
  const tab = (f: string, u: string, label: string) => {
    const active = from === f && to === u;
    return (
      <Link key={label} href={href(f, u)} prefetch={false} aria-current={active ? "true" : undefined} className={cn(buttonVariants({ variant: active ? "default" : "outline" }), !active && "bg-card")}>
        {label}
      </Link>
    );
  };
  const num = "num p-1.5 text-right whitespace-nowrap";

  return (
    <div className="grid grid-cols-1 gap-4">
      <div className="grid grid-cols-1 gap-3 print:hidden">
        <Link href={`/customers/${id}`} className="inline-flex min-h-11 w-fit items-center font-medium text-primary underline underline-offset-4">{t("back", { name: customer.name })}</Link>
        <h1 className="text-[1.5625rem] leading-tight font-bold">{t("title")}</h1>
        <p className="text-sm text-muted-foreground">{t("hint")}</p>
        <nav className="flex flex-wrap gap-2" aria-label={t("choose")}>
          {months.map((m) => tab(m.from, m.to, t(m.delta === 0 ? "thisMonth" : "lastMonth")))}
          {tab("", "", t("allTime"))}
        </nav>
        <form className="grid max-w-md gap-3" action={`/customers/${id}/statement`}>
          <EthDayField key={`f${from}`} name="from" label={t("from")} lang={locale} defaultValue={from} max={today} today={today} required={false} />
          <EthDayField key={`t${to}`} name="to" label={t("to")} lang={locale} defaultValue={to} max={today} today={today} required={false} />
          <Button type="submit" variant="outline" className="justify-self-start bg-card">{t("show")}</Button>
        </form>
        <div><PrintButton label={t("print")} /></div>
      </div>

      <section className="statement-a4 grid max-w-3xl grid-cols-1 gap-4 rounded-md border bg-card p-4 print:max-w-none print:rounded-none print:border-0 print:p-0" aria-labelledby="statement-title">
        <header className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-lg font-semibold break-words">{tenant.name}</p>
            <h2 id="statement-title" className="font-semibold">{t("title")}</h2>
          </div>
          <div className="min-w-0 text-sm sm:text-right">
            <p className="font-semibold break-words">{customer.name}</p>
            {customer.phone ? <p className="num">{customer.phone}</p> : null}
            <p>{periodLabel}</p>
            <p className="text-muted-foreground print:text-black">{t("printedOn", { date: formatEthiopianDate(today, locale) })}</p>
          </div>
        </header>

        <div className="overflow-x-auto print:overflow-visible" role="region" aria-labelledby="statement-title" tabIndex={0}>
          <table className="w-full min-w-[34rem] border-collapse text-sm print:min-w-0 print:text-[10pt]">
            <thead>
              <tr className="border-b-2 border-foreground text-left align-bottom">
                <th scope="col" className="p-1.5">{t("date")}</th>
                <th scope="col" className="p-1.5">{t("details")}</th>
                <th scope="col" className="p-1.5 text-right">{t("charged")}</th>
                <th scope="col" className="p-1.5 text-right">{t("paid")}</th>
                <th scope="col" className="p-1.5 text-right">{t("balance")}</th>
              </tr>
            </thead>
            <tbody>
              {from ? (
                <tr className="border-b">
                  <td className="p-1.5" />
                  <td className="p-1.5 italic">{t("opening")}</td>
                  <td /><td />
                  <td className={num}>{birr(period.opening)}</td>
                </tr>
              ) : null}
              {period.lines.length === 0 ? (
                <tr><td colSpan={5} className="p-3 text-center text-muted-foreground">{t("empty")}</td></tr>
              ) : (
                period.lines.map((l) => (
                  <tr key={l.id} className="break-inside-avoid border-b align-top">
                    <td className="num p-1.5 whitespace-nowrap">{eth(addisDay(l.at))}</td>
                    <td className="min-w-[11rem] p-1.5">
                      {l.method === null ? (
                        <>
                          <span className="num font-semibold">{l.plate}</span>{l.car ? ` ${l.car}` : ""} · {tJobs("jobNo", { no: l.jobNo })}
                        </>
                      ) : (
                        <>{t(l.paid < 0 ? "takenBack" : "payment", { method: tMethods.has(l.method) ? tMethods(l.method) : l.method })} · {tJobs("jobNo", { no: l.jobNo })}</>
                      )}
                    </td>
                    <td className={num}>{l.method === null ? birr(l.charged) : ""}</td>
                    <td className={num}>{l.method === null ? "" : birr(l.paid)}</td>
                    <td className={num}>{birr(l.balanceAfter)}</td>
                  </tr>
                ))
              )}
            </tbody>
            <tfoot>
              <tr className="border-t-2 border-foreground font-semibold">
                <td className="p-1.5" />
                <td className="p-1.5">{t("totals", { count: period.cars })}</td>
                <td className={num}>{birr(period.charged)}</td>
                <td className={num}>{birr(period.paid)}</td>
                <td className={num}>{birr(period.closing)}</td>
              </tr>
            </tfoot>
          </table>
        </div>
        <p className="text-base font-semibold">{period.closing > 0 ? t("due", { amount: birr(period.closing) }) : t("settled")}</p>
        {to && to < today && customer.balance !== period.closing ? <p className="text-sm">{t("nowOwes", { amount: birr(customer.balance) })}</p> : null}
        <div className="mt-8 grid grid-cols-2 gap-8 text-sm">
          <p className="border-t border-foreground pt-1">{t("signGarage")}</p>
          <p className="border-t border-foreground pt-1">{t("signCustomer")}</p>
        </div>
      </section>
    </div>
  );
}

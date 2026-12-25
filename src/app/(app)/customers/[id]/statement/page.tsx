import Link from "next/link";
import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { EthDayField } from "@/components/galmee/eth-day-field";
import { PaperLang } from "@/components/garage/paper-lang";
import { PrintButton } from "@/components/print-button";
import { Button, buttonVariants } from "@/components/ui/button";
import type { Locale } from "@/i18n/config";
import { accountPeriod } from "@/lib/account";
import { formatEthiopianDate } from "@/lib/ethiopian-date";
import { formatBirr } from "@/lib/money";
import { addisToday, currentEthiopianMonth, ethiopianMonthDates, shiftEthiopianMonth } from "@/lib/report-range";
import { cn } from "@/lib/utils";
import { getAccount } from "@/server/dal/account";
import { getCustomerDetail, listJobLines, type JobLines } from "@/server/dal/garage";
import { getPaperLocale } from "@/lib/paper-locale";
import { getSession } from "@/server/dal/session";
import { dayParam, uuidParam } from "@/server/validation";

/** Statement of account on A4: the paper a company with several cars asks for before it pays the month. */
export default async function CustomerStatementPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ from?: string; to?: string; lines?: string }> }) {
  const [{ id }, query] = await Promise.all([params, searchParams]);
  if (!uuidParam.safeParse(id).success) notFound();
  const today = addisToday();
  const pick = (v: string | undefined) => dayParam.safeParse(v).data ?? "";
  let from = pick(query.from);
  let to = pick(query.to);
  if (from && to && to < from) [from, to] = [to, from];

  const [detail, account, { tenant }, t, locale, paper] = await Promise.all([
    getCustomerDetail(id), getAccount(id), getSession(), getTranslations("account"), getLocale() as Promise<Locale>, getPaperLocale(),
  ]);
  if (!detail) notFound();
  const { customer } = detail;
  const addisDay = (at: string) => addisToday(Date.parse(at));
  const period = accountPeriod(account, from, to, addisDay);
  // The paper in the customer's language; what stays on the screen in ours.
  const [p, pMethods, pJobs] = await Promise.all([getTranslations({ locale: paper, namespace: "account" }), getTranslations({ locale: paper, namespace: "job.methods" }), getTranslations({ locale: paper, namespace: "jobs" })]);
  const pBirr = (n: number) => formatBirr(n, paper);
  const pEth = (d: string) => formatEthiopianDate(d, paper, { withEra: false });
  const months = [0, -1].flatMap((delta) => {
    const range = ethiopianMonthDates(shiftEthiopianMonth(currentEthiopianMonth(today), delta), today);
    return range ? [{ delta, ...range }] : [];
  });
  // With the parts and the work under each car it is one bill for all of them.
  const detailed = query.lines === "1";
  const jobLines = detailed ? await listJobLines([...new Set(period.lines.filter((l) => l.method === null).map((l) => l.jobId))], paper) : null;
  const href = (f: string, u: string, all = detailed) => {
    const s = new URLSearchParams({ ...(f ? { from: f } : {}), ...(u ? { to: u } : {}), ...(all ? { lines: "1" } : {}) }).toString();
    return `/customers/${id}/statement${s ? `?${s}` : ""}`;
  };
  const periodLabel = from || to ? p("period", { from: from ? pEth(from) : p("start"), to: pEth(to || today) }) : p("allTime");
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
          {detailed ? <input type="hidden" name="lines" value="1" /> : null}
          <EthDayField key={`f${from}`} name="from" label={t("from")} lang={locale} defaultValue={from} max={today} today={today} required={false} />
          <EthDayField key={`t${to}`} name="to" label={t("to")} lang={locale} defaultValue={to} max={today} today={today} required={false} />
          <Button type="submit" variant="outline" className="justify-self-start bg-card">{t("show")}</Button>
        </form>
        <nav className="flex flex-wrap gap-2" aria-label={t("detail")}>
          {[false, true].map((on) => (
            <Link key={String(on)} href={href(from, to, on)} prefetch={false} replace aria-current={on === detailed ? "true" : undefined} className={cn(buttonVariants({ variant: on === detailed ? "default" : "outline" }), "h-auto min-h-11 whitespace-normal", on !== detailed && "bg-card")}>
              {t(on ? "detailOn" : "detailOff")}
            </Link>
          ))}
        </nav>
        <PaperLang lang={paper} />
        <div><PrintButton label={t("print")} /></div>
      </div>

      <section lang={paper} className="statement-a4 grid max-w-3xl grid-cols-1 gap-4 rounded-md border bg-card p-4 print:max-w-none print:rounded-none print:border-0 print:p-0" aria-labelledby="statement-title">
        <header className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-lg font-semibold break-words">{tenant.name}</p>
            <h2 id="statement-title" className="font-semibold">{p("title")}</h2>
          </div>
          <div className="min-w-0 text-sm sm:text-right">
            <p className="font-semibold break-words">{customer.name}</p>
            {customer.phone ? <p className="num">{customer.phone}</p> : null}
            <p>{periodLabel}</p>
            <p className="text-muted-foreground print:text-black">{p("printedOn", { date: formatEthiopianDate(today, paper) })}</p>
          </div>
        </header>

        <div className="overflow-x-auto print:overflow-visible" role="region" aria-labelledby="statement-title" tabIndex={0}>
          <table className="ledger w-full min-w-[34rem] border-collapse text-sm print:min-w-0 print:text-[10pt]">
            <thead>
              <tr className="border-b-2 border-foreground text-left align-bottom">
                <th scope="col" className="p-1.5">{p("date")}</th>
                <th scope="col" className="p-1.5">{p("details")}</th>
                <th scope="col" className="p-1.5 text-right">{p("charged")}</th>
                <th scope="col" className="p-1.5 text-right">{p("paid")}</th>
                <th scope="col" className="p-1.5 text-right">{p("balance")}</th>
              </tr>
            </thead>
            <tbody>
              {from ? (
                <tr className="border-b">
                  <td className="p-1.5" />
                  <td className="p-1.5 italic">{p("opening")}</td>
                  <td /><td />
                  <td className={num}>{pBirr(period.opening)}</td>
                </tr>
              ) : null}
              {period.lines.length === 0 ? (
                <tr><td colSpan={5} className="p-3 text-center text-muted-foreground">{p("empty")}</td></tr>
              ) : (
                period.lines.map((l) => (
                  <tr key={l.id} className="break-inside-avoid border-b align-top">
                    <td className="num p-1.5 whitespace-nowrap">{pEth(addisDay(l.at))}</td>
                    <td className="min-w-[11rem] p-1.5">
                      {l.method === null ? (
                        <>
                          <span className="num font-semibold">{l.plate}</span>{l.car ? ` ${l.car}` : ""} · {pJobs("jobNo", { no: l.jobNo })}
                          {jobLines ? <JobDetail lines={jobLines.get(l.jobId)} total={l.charged} birr={pBirr} discount={p("discount")} /> : null}
                        </>
                      ) : (
                        <>{p(l.paid < 0 ? "takenBack" : "payment", { method: pMethods.has(l.method) ? pMethods(l.method) : l.method })} · {pJobs("jobNo", { no: l.jobNo })}</>
                      )}
                    </td>
                    <td className={num}>{l.method === null ? pBirr(l.charged) : ""}</td>
                    <td className={num}>{l.method === null ? "" : pBirr(l.paid)}</td>
                    <td className={num}>{pBirr(l.balanceAfter)}</td>
                  </tr>
                ))
              )}
            </tbody>
            <tfoot>
              <tr className="border-t-2 border-foreground font-semibold">
                <td className="p-1.5" />
                <td className="p-1.5">{p("totals", { count: period.cars })}</td>
                <td className={num}>{pBirr(period.charged)}</td>
                <td className={num}>{pBirr(period.paid)}</td>
                <td className={num}>{pBirr(period.closing)}</td>
              </tr>
            </tfoot>
          </table>
        </div>
        <p className="text-base font-semibold">{period.closing > 0 ? p("due", { amount: pBirr(period.closing) }) : p("settled")}</p>
        {to && to < today && customer.balance !== period.closing ? <p className="text-sm">{p("nowOwes", { amount: pBirr(customer.balance) })}</p> : null}
        <div className="mt-8 grid grid-cols-2 gap-8 text-sm">
          <p className="border-t border-foreground pt-1">{p("signGarage")}</p>
          <p className="border-t border-foreground pt-1">{p("signCustomer")}</p>
        </div>
      </section>
    </div>
  );
}

/** What was done on one car: every part and every piece of work with its price, and the discount when there was one. */
function JobDetail({ lines, total, birr, discount }: { lines: JobLines | undefined; total: number; birr: (n: number) => string; discount: string }) {
  if (!lines) return null;
  const rows = [
    ...lines.parts.map((x) => ({ id: x.id, name: x.qty === 1 ? x.name : `${x.name} × ${x.qty}`, amount: x.lineTotal })),
    ...lines.labour.map((x) => ({ id: x.id, name: x.description, amount: x.amount })),
  ];
  const off = (rows.reduce((n, r) => n + Math.round(r.amount * 100), 0) - Math.round(total * 100)) / 100;
  return (
    <ul className="mt-1 grid gap-0.5 text-xs">
      {[...rows, ...(off > 0 ? [{ id: "off", name: discount, amount: -off }] : [])].map((r) => (
        <li key={r.id} className="flex justify-between gap-3">
          <span className="min-w-0 break-words">{r.name}</span>
          <span className="num shrink-0">{birr(r.amount)}</span>
        </li>
      ))}
    </ul>
  );
}

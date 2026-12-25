import Link from "next/link";
import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { CustomerTelegramCard } from "@/components/telegram/customer-telegram-card";
import { ListSheet } from "@/components/galmee/list-row";
import { CorrectCustomer } from "@/components/garage/correct-details";
import { JobRow } from "@/components/garage/job-row";
import { Plate } from "@/components/garage/plate";
import type { Locale } from "@/i18n/config";
import { formatEthiopianDate } from "@/lib/ethiopian-date";
import { formatBirr } from "@/lib/money";
import { customerStats } from "@/lib/customer-stats";
import { ledgerToCeilingEntries, suggestCeiling } from "@/lib/credit-ceiling";
import { getCustomerDetail, listCustomerHandedOver } from "@/server/dal/garage";
import { getPaperLocale } from "@/lib/paper-locale";
import { addisDay } from "@/lib/service-sticker";
import { getSession } from "@/server/dal/session";
import { PayJobsForm } from "@/components/garage/pay-jobs-form";
import { PaperLang } from "@/components/garage/paper-lang";
import { PaymentReminder } from "@/components/garage/payment-reminder";
import { platesLine } from "@/lib/payment-reminder";
import { uuidParam } from "@/server/validation";

const LINES_SHOWN = 20;

export default async function CustomerPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ all?: string }> }) {
  const [{ id }, { all }] = await Promise.all([params, searchParams]);
  if (!uuidParam.safeParse(id).success) notFound();
  const locale = (await getLocale()) as Locale;
  // The reminder is written in the customer's language.
  const paper = await getPaperLocale();
  const [detail, t, tr, say, { tenant, profile }, handedOver] = await Promise.all([
    getCustomerDetail(id),
    getTranslations("customers"),
    getTranslations("reminder"),
    getTranslations({ locale: paper, namespace: "reminder" }),
    getSession(),
    // Only a history line hangs on this; a failure leaves it out, never the page.
    listCustomerHandedOver(id).catch(() => null),
  ]);
  if (!detail) notFound();
  const stats = handedOver && profile.role !== "staff" ? customerStats(handedOver) : null;
  // Owner and manager only: what this customer demonstrably repays in a month, from this garage's own book.
  const ceiling = profile.role !== "staff" ? suggestCeiling(ledgerToCeilingEntries(detail.ledger, detail.customer.balance), new Date().toISOString()) : null;
  const { customer, vehicles, unpaidJobs, ledger } = detail;
  const reminderPlates = platesLine(unpaidJobs.map((j) => j.vehicle.plate));
  return (
    <div className="grid grid-cols-1 gap-5">
      <header className="grid gap-1">
        <h1 className="text-[1.5625rem] leading-tight font-bold">{customer.name}</h1>
        {customer.phone ? (
          <a href={`tel:${customer.phone}`} className="num justify-self-start underline underline-offset-4">
            {customer.phone}
          </a>
        ) : null}
        <p className={`num text-lg font-bold ${customer.balance > 0 ? "text-destructive" : ""}`}>
          {customer.balance > 0 ? t("owes", { amount: formatBirr(customer.balance, locale) }) : t("clear")}
        </p>
        {stats && stats.jobs > 0 && stats.firstAt && stats.lastAt ? (
          <p className="text-sm text-muted-foreground">
            {t("history", {
              count: stats.jobs,
              billed: formatBirr(stats.billed, locale),
              since: formatEthiopianDate(addisDay(stats.firstAt), locale, { withEra: false }),
              last: formatEthiopianDate(addisDay(stats.lastAt), locale, { withEra: false }),
            })}
          </p>
        ) : null}
      </header>

      {profile.role !== "staff" ? <CorrectCustomer customer={customer} /> : null}

      <section className="grid gap-2">
        <h2 className="text-lg font-semibold">{t("vehicles")}</h2>
        {vehicles.length === 0 ? (
          <p className="text-muted-foreground">{t("noVehicles")}</p>
        ) : (
          <ul className="flex flex-wrap gap-2">
            {vehicles.map((v) => (
              <li key={v.id}>
                <Link href={`/vehicles/${v.id}`}>
                  <Plate plate={v.plate} />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      {customer.balance > 0 ? (
        <section className="grid gap-2 rounded-md border bg-card p-4 md:max-w-md" aria-labelledby="reminder-title">
          <h2 id="reminder-title" className="text-lg font-semibold">{tr("title")}</h2>
          <p className="text-sm text-muted-foreground">{tr("hint")}</p>
          <PaperLang lang={paper} />
          <PaymentReminder
            phone={customer.phone}
            text={
              reminderPlates
                ? say("text", { garage: tenant.name, name: customer.name, amount: formatBirr(customer.balance, paper), plates: reminderPlates })
                : say("textNoPlate", { garage: tenant.name, name: customer.name, amount: formatBirr(customer.balance, paper) })
            }
          />
        </section>
      ) : null}

      {unpaidJobs.length > 0 ? (
        <section className="grid gap-1">
          <h2 className="text-lg font-semibold">{t("unpaidJobs")}</h2>
          <ListSheet>
            {unpaidJobs.map((job) => (
              <JobRow key={job.id} job={job} showOwes />
            ))}
          </ListSheet>
          {unpaidJobs.length > 1 ? (
            <details className="mt-2 rounded-md border bg-card px-4 md:max-w-md">
              <summary className="flex min-h-12 cursor-pointer items-center font-semibold">{t("payAllTitle")}</summary>
              <div className="border-t py-4">
                <PayJobsForm
                  jobs={[...unpaidJobs].sort((x, y) => x.openedAt.localeCompare(y.openedAt)).map((j) => ({ id: j.id, jobNo: j.jobNo, plate: j.vehicle.plate, balance: j.balance }))}
                />
              </div>
            </details>
          ) : null}
        </section>
      ) : null}

      <section className="grid gap-2">
        <h2 className="text-lg font-semibold">{t("statement")}</h2>
        {ceiling ? (
          <p className="grid gap-0.5 rounded-md border bg-card p-3 text-sm md:max-w-md">
            <span className="font-semibold">
              {t("ceiling", { amount: formatBirr(ceiling.ceiling, locale), days: ceiling.typicalDays })}
            </span>
            <span className="text-muted-foreground">{t("ceilingBecause", { count: ceiling.repayments })}</span>
          </p>
        ) : null}
        {ledger.length === 0 ? (
          <p className="text-muted-foreground">{t("noStatement")}</p>
        ) : (
          <ul>
            {(all === "1" ? ledger : ledger.slice(0, LINES_SHOWN)).map((l) => (
              <li key={l.id} className="flex items-baseline justify-between gap-3 border-b py-2">
                <span>
                  <span className="block font-medium">{l.type === "debt" ? t("debt") : t("repayment")}</span>
                  <span className="num text-sm text-muted-foreground">
                    {formatEthiopianDate(addisDay(l.createdAt), locale)}
                    {l.dueDate ? ` · ${t("due", { date: formatEthiopianDate(l.dueDate, locale) })}` : ""}
                  </span>
                </span>
                <span className={`num ${l.type === "debt" ? "font-semibold text-destructive" : ""}`}>
                  {l.type === "debt" ? "+" : "−"}
                  {formatBirr(l.amount, locale)}
                </span>
              </li>
            ))}
          </ul>
        )}
        {all !== "1" && ledger.length > LINES_SHOWN ? (
          <Link href={`/customers/${id}?all=1`} prefetch={false} scroll={false} className="inline-flex min-h-11 w-fit items-center font-medium text-primary underline underline-offset-4">{t("showAllLines", { count: ledger.length })}</Link>
        ) : null}
        {stats === null || stats.jobs > 0 ? (
          <Link href={`/customers/${id}/statement`} prefetch={false} className="inline-flex min-h-11 w-fit items-center font-medium text-primary underline underline-offset-4">{t("account")}</Link>
        ) : null}
      </section>
      <CustomerTelegramCard customerId={id} phone={customer.phone} />
    </div>
  );
}

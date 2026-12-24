import Link from "next/link";
import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { ArrowLeft } from "lucide-react";
import { ProformaMaker } from "@/components/galmee/proforma-maker";
import type { Locale } from "@/i18n/config";
import { isoToEth } from "@/lib/galmee/eth-calendar";
import { newProforma, proformaNumber, proformaStrings } from "@/lib/galmee/proforma";
import { getPaperLocale } from "@/lib/paper-locale";
import { addisToday } from "@/lib/report-range";
import { getJob, getJobLines, listCommonLabour, listParts } from "@/server/dal/garage";
import { getSession } from "@/server/dal/session";
import { uuidParam } from "@/server/validation";

/** A proforma for an insurance, an office or an NGO: from a job card with its parts and work, or empty. */
export default async function ProformaPage({ searchParams }: { searchParams: Promise<{ job?: string }> }) {
  const { job: asked } = await searchParams;
  if (asked !== undefined && !uuidParam.safeParse(asked).success) notFound();
  const [locale, paper] = await Promise.all([getLocale() as Promise<Locale>, getPaperLocale()]);
  const [{ tenant, userId }, job, lines, parts, labour, t, tp, tCustomers] = await Promise.all([
    getSession(),
    asked ? getJob(asked) : null,
    asked ? getJobLines(asked, paper) : null,
    listParts(paper),
    listCommonLabour(),
    getTranslations("job"),
    getTranslations({ locale: paper, namespace: "job" }),
    getTranslations("customers"),
  ]);
  if (asked && !job) notFound();
  const today = addisToday();
  const s = proformaStrings(locale);
  const start = newProforma({
    source: job ? `job:${job.id}` : "",
    number: proformaNumber(isoToEth(today), 1),
    customer: job?.customer.name,
    lang: paper,
    about: job ? [`${tp("invoiceVehicle")}: ${job.vehicle.plate}`, job.vehicle.make, job.vehicle.model].filter(Boolean).join(" ") : "",
    lines: lines
      ? [
          ...lines.parts.map((p) => ({ name: p.name, qty: String(p.qty), price: String(p.unitPrice) })),
          ...lines.labour.map((l) => ({ name: l.description, qty: "1", price: String(l.amount) })),
        ]
      : undefined,
  });

  return (
    <div className="grid max-w-2xl grid-cols-1 gap-5 print:max-w-none">
      <div className="grid gap-1 print:hidden">
        <Link href={job ? `/jobs/${job.id}` : "/customers"} className="inline-flex min-h-11 w-fit items-center gap-2 text-sm text-primary">
          <ArrowLeft className="size-4" aria-hidden />
          {job ? t("backToJob") : tCustomers("title")}
        </Link>
        <h1 className="text-[1.5625rem] leading-tight font-bold">{s.title}</h1>
        <p className="text-muted-foreground">{s.intro}</p>
      </div>
      <ProformaMaker
        lang={locale}
        scope={`garage:${tenant.id}:${userId}`}
        today={today}
        business={{ name: tenant.name, logoUrl: tenant.logoUrl }}
        start={start}
        prices={[...labour.map((l) => ({ name: l.description, price: l.amount })), ...parts.map((p) => ({ name: p.name, price: p.price }))]}
      />
    </div>
  );
}

"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CloudOff } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { CashGiven } from "@/components/galmee/cash-given";
import { selectClass } from "@/components/garage/fields";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { Locale } from "@/i18n/config";
import { garageErrorKey } from "@/lib/garage-errors";
import { QueueClosedError } from "@/lib/galmee/offline-queue";
import { useBilling } from "@/lib/galmee/use-billing";
import { formatBirr } from "@/lib/money";
import { getOffline } from "@/lib/offline";
import { parsePayAmount } from "@/lib/pay-amount";
import { owedTogether, splitOverJobs, type JobOwing, type JobPart } from "@/lib/pay-jobs";

const METHODS = ["cash", "telebirr", "cbe_birr", "bank", "other"] as const;
type Plan = { parts: (JobPart & { ref: string })[]; method: string; reference: string };

/**
 * A customer with several cars pays them in one go. Every job gets its own payment with its own reference; what could not
 * be sent waits on the phone under it. After a refusal the page shows what is still open, so nothing is paid twice.
 */
export function PayJobsForm({ jobs }: { jobs: JobOwing[] }) {
  const t = useTranslations("job");
  const tCustomer = useTranslations("customers");
  const tErrors = useTranslations("errors");
  const tQueue = useTranslations("offlineQueue");
  const locale = useLocale() as Locale;
  const router = useRouter();
  const { locked } = useBilling();
  const owed = owedTogether(jobs);
  const [text, setText] = useState(String(owed));
  const [method, setMethod] = useState("cash");
  const [reference, setReference] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [note, setNote] = useState<{ text: string; waits: boolean } | null>(null);
  const typed = parsePayAmount(text);
  const parts = typed === null ? null : splitOverJobs(typed, jobs);
  const birr = (n: number) => formatBirr(n, locale);

  async function send(plan: Plan) {
    let waits = false;
    for (const p of plan.parts) {
      const result = await getOffline().engine.callOrQueue("gr_pay_job", { p_job: p.job, p_amount: p.amount, p_method: plan.method, p_reference: plan.reference || null, p_client_ref: p.ref });
      if (result.status === "rejected") return { error: garageErrorKey(result.error.message) };
      if (result.status === "queued") waits = true;
    }
    return { waits };
  }

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (typed === null) return setError("bad_amount");
    if (!parts) return setError("overpayment");
    setPending(true);
    setError(null);
    setNote(null);
    try {
      const result = await send({ parts: parts.map((p) => ({ ...p, ref: crypto.randomUUID() })), method, reference: reference.trim().slice(0, 80) });
      if (result.error) setError(result.error);
      else {
        setNote({ waits: Boolean(result.waits), text: result.waits ? tQueue("paymentQueued", { amount: birr(typed) }) : t("saved") });
        setText("");
        setReference("");
        setMethod("cash");
      }
    } catch (e) {
      setError(e instanceof QueueClosedError ? "locked" : "generic");
    }
    // Also after a refusal: jobs before it are paid, and the amounts on the screen must say so.
    router.refresh();
    setPending(false);
  }

  return (
    <form onSubmit={onSubmit} className="grid gap-3" noValidate>
      <p className="text-sm text-muted-foreground">{tCustomer("payAllHint")}</p>
      <div className="grid grid-cols-2 gap-3">
        <div className="grid gap-2">
          <Label htmlFor="allAmount">{t("amount")}</Label>
          <Input id="allAmount" inputMode="decimal" required value={text} onChange={(e) => setText(e.target.value)} autoComplete="off" className="num" />
        </div>
        <div className="grid content-start gap-2">
          <Label htmlFor="allMethod">{t("method")}</Label>
          <select id="allMethod" value={method} onChange={(e) => setMethod(e.target.value)} className={selectClass}>
            {METHODS.map((m) => (
              <option key={m} value={m}>
                {t(`methods.${m}`)}
              </option>
            ))}
          </select>
        </div>
      </div>
      {typed !== owed ? (
        <Button type="button" variant="outline" className="h-auto min-h-11 justify-self-start whitespace-normal" onClick={() => setText(String(owed))}>
          {t("payAll", { amount: birr(owed) })}
        </Button>
      ) : null}
      {method === "cash" && typed !== null ? <CashGiven key={typed} total={typed} lang={locale} birr={birr} /> : null}
      {parts && parts.length > 0 ? (
        <ul className="num grid gap-1 text-sm" aria-label={tCustomer("payAllSplit")}>
          {parts.map((p) => {
            const j = jobs.find((x) => x.id === p.job);
            return j ? (
              <li key={p.job} className="flex justify-between gap-3">
                <span className="min-w-0 break-words">
                  {tCustomer("payAllJob", { no: j.jobNo, plate: j.plate })}
                  {p.amount < j.balance ? <span className="text-muted-foreground"> · {tCustomer("payAllLeft", { amount: birr(Math.round((j.balance - p.amount) * 100) / 100) })}</span> : null}
                </span>
                <span className="font-semibold whitespace-nowrap">{birr(p.amount)}</span>
              </li>
            ) : null;
          })}
        </ul>
      ) : null}
      <div className="grid gap-2">
        <Label htmlFor="allReference">{t("reference")}</Label>
        <Input id="allReference" value={reference} onChange={(e) => setReference(e.target.value)} maxLength={80} autoComplete="off" />
      </div>
      {locked || error ? (
        <p role="alert" className="text-sm text-destructive">
          {tErrors(locked || !error ? "locked" : error)}
        </p>
      ) : null}
      {note ? (
        <p role="status" className="flex items-start gap-2 text-sm text-muted-foreground">
          {note.waits ? <CloudOff className="mt-0.5 size-4 shrink-0" aria-hidden /> : null}
          {note.text}
        </p>
      ) : null}
      <Button type="submit" size="lg" disabled={pending || locked} aria-busy={pending}>
        {t("recordPayment")}
      </Button>
    </form>
  );
}

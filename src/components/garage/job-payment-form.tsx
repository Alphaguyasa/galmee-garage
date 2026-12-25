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

const METHODS = ["cash", "telebirr", "cbe_birr", "bank", "other"] as const;

/**
 * Records a payment on a job straight from the phone. With no network it waits in
 * the phone's queue and is sent later; the same `client_ref` on every try means a
 * retry or a double tap can never record it twice.
 */
export function JobPaymentForm({ jobId, balance }: { jobId: string; balance: number }) {
  const t = useTranslations("job");
  const tErrors = useTranslations("errors");
  const tQueue = useTranslations("offlineQueue");
  const locale = useLocale() as Locale;
  const router = useRouter();
  const { locked } = useBilling();
  const [clientRef, setClientRef] = useState(() => crypto.randomUUID());
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [text, setText] = useState(String(balance));
  const [method, setMethod] = useState("cash");
  const [note, setNote] = useState<string | null>(null);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const element = event.currentTarget;
    const form = new FormData(element);
    const amount = parsePayAmount(text);
    if (amount === null) return setError("bad_amount");
    if (amount > balance) return setError("overpayment");
    const reference = String(form.get("reference") ?? "").trim().slice(0, 80);

    setPending(true);
    setError(null);
    setNote(null);
    try {
      const result = await getOffline().engine.callOrQueue("gr_pay_job", {
        p_job: jobId,
        p_amount: amount,
        p_method: method,
        p_reference: reference || null,
        p_client_ref: clientRef,
      });
      if (result.status === "ok") {
        setClientRef(crypto.randomUUID());
        // The transaction number belongs to this payment, not to the next one.
        element.reset();
        setText("");
        setMethod("cash");
        setNote(t("saved"));
        router.refresh();
      } else if (result.status === "queued") {
        setClientRef(crypto.randomUUID());
        // The transaction number belongs to this payment, not to the next one.
        element.reset();
        setText("");
        setMethod("cash");
        setNote(tQueue("paymentQueued", { amount: formatBirr(amount, locale) }));
      } else {
        setError(garageErrorKey(result.error.message));
      }
    } catch (e) {
      setError(e instanceof QueueClosedError ? "locked" : "generic");
    }
    setPending(false);
  }

  const typed = parsePayAmount(text);

  return (
    <form onSubmit={onSubmit} className="grid gap-3" noValidate>
      <div className="grid grid-cols-2 gap-3">
        <div className="grid gap-2">
          <Label htmlFor="payAmount">{t("amount")}</Label>
          <Input id="payAmount" name="amount" inputMode="decimal" required value={text} onChange={(e) => setText(e.target.value)} autoComplete="off" className="num" />
        </div>
        <div className="grid content-start gap-2">
          <Label htmlFor="payMethod">{t("method")}</Label>
          <select id="payMethod" name="method" value={method} onChange={(e) => setMethod(e.target.value)} className={selectClass}>
            {METHODS.map((m) => (
              <option key={m} value={m}>
                {t(`methods.${m}`)}
              </option>
            ))}
          </select>
        </div>
      </div>
      {typed !== balance ? (
        <Button type="button" variant="outline" className="h-auto min-h-11 justify-self-start whitespace-normal" onClick={() => setText(String(balance))}>
          {t("payAll", { amount: formatBirr(balance, locale) })}
        </Button>
      ) : null}
      {method === "cash" && typed !== null ? <CashGiven key={typed} total={typed} lang={locale} birr={(n) => formatBirr(n, locale)} /> : null}
      <div className="grid gap-2">
        <Label htmlFor="reference">{t("reference")}</Label>
        <Input id="reference" name="reference" maxLength={80} autoComplete="off" />
      </div>
      {locked || error ? (
        <p role="alert" className="text-sm text-destructive">
          {tErrors(locked || !error ? "locked" : error)}
        </p>
      ) : null}
      {note ? (
        <p role="status" className="flex items-start gap-2 text-sm text-muted-foreground">
          {note !== t("saved") ? <CloudOff className="mt-0.5 size-4 shrink-0" aria-hidden /> : null}
          {note}
        </p>
      ) : null}
      <Button type="submit" size="lg" disabled={pending || locked} aria-busy={pending}>
        {t("recordPayment")}
      </Button>
    </form>
  );
}

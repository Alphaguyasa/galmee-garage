"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { shopEntryAction } from "@/actions/shops";
import { EthDayField } from "@/components/galmee/eth-day-field";
import { ActionForm } from "@/components/garage/action-form";
import { selectClass } from "@/components/garage/fields";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { Locale } from "@/i18n/config";
import { shiftDay } from "@/lib/galmee/eth-calendar";

const METHODS = ["cash", "telebirr", "cbe_birr", "bank"] as const;

/** Parts taken on credit, or a payment to the shop. */
export function ShopEntryForm({ shop, name, kind, owed, today }: { shop: string; name: string; kind: "bill" | "payment"; owed: number; today: string }) {
  const t = useTranslations("shops");
  const tMethods = useTranslations("job.methods");
  const locale = useLocale() as Locale;
  const [amount, setAmount] = useState("");
  const [method, setMethod] = useState<string>("cash");
  const id = (k: string) => `${kind}-${k}`;
  return (
    <ActionForm action={shopEntryAction} submitLabel={t(kind === "bill" ? "saveBill" : "savePayment")} doneLabel={t("saved")} className="grid gap-3 pt-2">
      <input type="hidden" name="shop" value={shop} />
      <input type="hidden" name="shopName" value={name} />
      <input type="hidden" name="kind" value={kind} />
      <div className="grid gap-2">
        <Label htmlFor={id("amount")}>{t(kind === "bill" ? "billAmount" : "paymentAmount")}</Label>
        <Input id={id("amount")} name="amount" required inputMode="decimal" autoComplete="off" className="num" value={amount} onChange={(e) => setAmount(e.target.value)} />
        {kind === "payment" && owed > 0 ? (
          <Button type="button" variant="outline" className="min-h-11 justify-self-start" onClick={() => setAmount(String(owed))}>{t("payAll")}</Button>
        ) : null}
      </div>
      {kind === "payment" ? (
        <>
          <div className="grid gap-2">
            <Label htmlFor={id("method")}>{t("method")}</Label>
            <select id={id("method")} name="method" value={method} onChange={(e) => setMethod(e.target.value)} className={selectClass}>
              {METHODS.map((m) => <option key={m} value={m}>{tMethods(m)}</option>)}
            </select>
          </div>
          {method === "cash" ? (
            <label className="flex min-h-12 cursor-pointer items-center gap-3">
              <input type="checkbox" name="drawer" defaultChecked className="size-6 shrink-0 accent-primary" />
              {t("drawer")}
            </label>
          ) : null}
        </>
      ) : null}
      <EthDayField name="day" label={t(kind === "bill" ? "billDay" : "paymentDay")} lang={locale} defaultValue={today} min={shiftDay(today, -366)} max={today} today={today} />
      {kind === "bill" ? <EthDayField name="due" label={t("due")} lang={locale} defaultValue="" min={shiftDay(today, -366)} max={shiftDay(today, 366)} today={shiftDay(today, 366)} required={false} /> : null}
      <div className="grid gap-2">
        <Label htmlFor={id("note")}>{t("entryNote")}</Label>
        <Input id={id("note")} name="note" maxLength={200} autoComplete="off" />
      </div>
    </ActionForm>
  );
}

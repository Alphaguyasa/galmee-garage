"use client";

import { useState } from "react";
import { Check, Copy, MessageSquareText, Send } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button, buttonVariants } from "@/components/ui/button";
import { smsHref, telegramShareHref } from "@/lib/payment-reminder";

/**
 * A ready message with send-by-SMS (from the phone's own SMS app), share and copy. Used for the
 * payment reminder, the job invoice sent as text and the buying list; `ns` picks the button labels.
 * With `editable` the text can be changed before it goes out; give it a `key` so a new text replaces the old one.
 */
export function PaymentReminder({ text: ready, phone, ns = "reminder", editable = false }: { text: string; phone: string | null; ns?: "reminder" | "invoiceShare" | "buyList"; editable?: boolean }) {
  const t = useTranslations(ns);
  const fieldId = `${ns}-text`;
  const [edited, setEdited] = useState(ready);
  const text = editable ? edited : ready;
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(false);
    }
  }

  async function share(event: React.MouseEvent<HTMLAnchorElement>) {
    if (typeof navigator.share !== "function") return;
    event.preventDefault();
    try {
      await navigator.share({ text });
    } catch {
      // Closed the share sheet: nothing to do.
    }
  }

  return (
    <div className="grid gap-3">
      <label htmlFor={fieldId} className="text-sm text-muted-foreground">
        {t("preview")}
      </label>
      <textarea
        id={fieldId}
        readOnly={!editable}
        onChange={editable ? (e) => setEdited(e.target.value) : undefined}
        value={text}
        rows={ns === "reminder" ? 4 : 8}
        className={`w-full min-w-0 resize-none rounded-md border border-input px-3 py-2 ${editable ? "bg-card text-base" : "bg-muted text-sm"}`}
      />
      <div className="grid grid-cols-[repeat(auto-fit,minmax(8.5rem,1fr))] gap-3">
        {phone ? (
          <a href={smsHref(phone, text)} className={buttonVariants({ size: "lg" })}>
            <MessageSquareText aria-hidden />
            {t("sms")}
          </a>
        ) : null}
        <a href={telegramShareHref(text)} target="_blank" rel="noopener noreferrer" onClick={share} className={buttonVariants({ variant: phone ? "outline" : "default", size: "lg" })}>
          <Send aria-hidden />
          {t("share")}
        </a>
        <Button type="button" variant="outline" size="lg" onClick={copy}>
          {copied ? <Check aria-hidden /> : <Copy aria-hidden />}
          {copied ? t("copied") : t("copy")}
        </Button>
      </div>
      <p role="status" aria-live="polite" className="sr-only">
        {copied ? t("copied") : ""}
      </p>
    </div>
  );
}

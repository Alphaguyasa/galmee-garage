"use client";

import { useState, useTransition } from "react";
import { CircleCheck, CircleDashed, Send } from "lucide-react";
import { ReceiptQr } from "@/components/galmee/receipt-qr";
import { SendText } from "@/components/galmee/send-text";
import { StatusBadge } from "@/components/galmee/status-badge";
import { Button } from "@/components/ui/button";
import { customerInvite, customerTelegramStrings } from "@/lib/galmee/customer-telegram";

type LinkResult = { ok: true; url: string } | { ok: false; code: "too_many" | "not_ready" | "generic" };

/** Owner and managers, on the page of one customer: connected or not, a code to scan at the counter, a text with the link. */
export function CustomerTelegram({
  customerId, phone, business, lang, links, onInvite, onDisconnect,
}: {
  customerId: string;
  phone: string | null;
  business: string;
  lang: string;
  links: { id: string; since: string }[];
  onInvite: (customerId: string) => Promise<LinkResult>;
  onDisconnect: (linkId: string) => Promise<boolean>;
}) {
  const s = customerTelegramStrings(lang);
  const [url, setUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const run = (work: () => Promise<string | null>) => {
    setError(null);
    start(async () => {
      try {
        setError(await work());
      } catch {
        setError(s.errors.generic);
      }
    });
  };
  const invite = () => run(async () => {
    const r = await onInvite(customerId);
    if (!r.ok) return s.errors[r.code];
    setUrl(r.url);
    return null;
  });

  return (
    <section aria-labelledby="customer-telegram" className="grid gap-3 rounded-lg border bg-card p-4 print:hidden">
      <h2 id="customer-telegram" className="font-semibold">{s.title}</h2>
      {links.length === 0 ? (
        <div><StatusBadge tone="neutral" icon={CircleDashed}>{s.notConnected}</StatusBadge></div>
      ) : (
        <ul className="grid gap-2">
          {links.map((l) => (
            <li key={l.id} className="flex flex-wrap items-center justify-between gap-2">
              <StatusBadge tone="ok" icon={CircleCheck}>{s.since(l.since)}</StatusBadge>
              <Button type="button" variant="outline" disabled={pending} onClick={() => run(async () => ((await onDisconnect(l.id)) ? null : s.errors.generic))}>{s.disconnect}</Button>
            </li>
          ))}
        </ul>
      )}
      <p className="text-sm text-muted-foreground">{s.why}</p>
      {url ? (
        <div className="grid gap-2">
          <p className="text-sm">{s.scan}</p>
          <div className="justify-self-start rounded-md bg-white p-2"><ReceiptQr value={url} size={176} label={s.code} /></div>
          <p className="text-sm text-muted-foreground">{s.expires}</p>
          <SendText phone={phone} lang={lang} text={customerInvite(lang, business, url)} />
        </div>
      ) : null}
      {error ? <p role="alert" className="text-sm text-destructive">{error}</p> : null}
      <Button type="button" variant="outline" disabled={pending} aria-busy={pending} onClick={invite} className="justify-self-start">
        <Send className="size-4" aria-hidden />
        {url ? s.again : s.invite}
      </Button>
    </section>
  );
}

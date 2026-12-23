"use client";

import { useActionState, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { repeatVisitAction } from "@/actions/garage";
import { Button } from "@/components/ui/button";
import type { Locale } from "@/i18n/config";
import { formatBirr } from "@/lib/money";
import { canRepeat, type RepeatLine } from "@/lib/repeat-lines";
import { steady } from "@/lib/galmee/steady";

/** The parts and work of an earlier job, ticked and ready to go on this one in one step. */
export function RepeatVisit({ jobId, sourceId, title, lines, startOpen }: { jobId: string; sourceId: string; title: string; lines: RepeatLine[]; startOpen?: boolean }) {
  const t = useTranslations("repeat");
  const tErrors = useTranslations("errors");
  const locale = useLocale() as Locale;
  // One reference per opened list; each line gets its own from it on the server, so sending twice adds nothing twice.
  const [clientRef] = useState(() => crypto.randomUUID());
  const [state, action, pending] = useActionState(steady(repeatVisitAction), undefined);
  return (
    <details className="rounded-md border bg-card p-3 md:max-w-xl" open={startOpen}>
      <summary className="flex min-h-10 cursor-pointer items-center font-semibold">{title}</summary>
      <form
        action={(data) => {
          data.set("clientRef", clientRef);
          action(data);
        }}
        className="grid gap-3 pt-1"
      >
        <p className="text-sm text-muted-foreground">{t("hint")}</p>
        <input type="hidden" name="job" value={jobId} />
        <input type="hidden" name="source" value={sourceId} />
        <ul>
          {lines.map((l) => (
            <li key={l.id} className="border-t">
              <label className={`flex min-h-12 items-center gap-3 py-2 ${canRepeat(l) ? "cursor-pointer" : "text-muted-foreground"}`}>
                <input type="checkbox" name="line" value={l.id} defaultChecked={canRepeat(l)} disabled={!canRepeat(l)} className="size-5 shrink-0 accent-primary" />
                <span className="min-w-0 flex-1 text-sm">
                  <span className="block font-medium break-words">
                    {l.label}
                    {l.kind === "part" ? ` × ${l.qty}` : ""}
                  </span>
                  {l.kind === "part" && l.stock !== "ok" ? <span className="block">{l.stock === "gone" ? t("gone") : t("short", { onHand: l.onHand })}</span> : null}
                </span>
                {canRepeat(l) ? <span className="num shrink-0 text-sm">{formatBirr(l.amount, locale)}</span> : null}
              </label>
            </li>
          ))}
        </ul>
        {state?.error ? (
          <p role="alert" className="text-sm text-destructive">
            {tErrors(state.error)}
          </p>
        ) : null}
        <Button type="submit" size="lg" disabled={pending || !lines.some(canRepeat)} aria-busy={pending}>
          {t("add")}
        </Button>
      </form>
    </details>
  );
}

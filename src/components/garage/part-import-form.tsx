"use client";

import Link from "next/link";
import { useActionState, useMemo, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { CircleCheck, FileUp, TriangleAlert } from "lucide-react";
import { importPartsAction } from "@/actions/garage";
import { KeptForm } from "@/components/galmee/kept-form";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import type { Locale } from "@/i18n/config";
import { formatBirr } from "@/lib/money";
import { MAX_IMPORT_CHARS, MAX_IMPORT_ROWS, planPartImport, type KnownPart } from "@/lib/part-import";
import { steady } from "@/lib/galmee/steady";

/** Pick a CSV file, see which parts will be added and which lines are skipped (and why), then add them. */
export function PartImportForm({ known }: { known: KnownPart[] }) {
  const t = useTranslations("partImport");
  const locale = useLocale() as Locale;
  const [state, formAction, pending] = useActionState(steady(importPartsAction), undefined);
  const [csv, setCsv] = useState("");
  const [fileError, setFileError] = useState<string | null>(null);
  const plan = useMemo(() => (csv ? planPartImport(csv, known) : null), [csv, known]);

  async function onFile(file: File | undefined) {
    setFileError(null);
    setCsv("");
    if (!file) return;
    if (file.size > MAX_IMPORT_CHARS * 4) {
      setFileError("errorTooBig");
      return;
    }
    const text = await file.text();
    if (text.length > MAX_IMPORT_CHARS) {
      setFileError("errorTooBig");
      return;
    }
    setCsv(text);
  }

  if (state?.added !== undefined) {
    return (
      <div className="grid gap-4">
        <p role="status" className="flex items-start gap-2 font-semibold text-money-in">
          <CircleCheck className="mt-0.5 size-5 shrink-0" aria-hidden />
          {t("done", { count: state.added })}
        </p>
        {state.skipped ? <p className="text-sm">{t("doneSkipped", { count: state.skipped })}</p> : null}
        {state.failed ? <p className="text-sm text-warn">{t("doneFailed", { count: state.failed })}</p> : null}
        {state.stockFailed ? <p className="text-sm text-warn">{t("doneStockFailed", { count: state.stockFailed })}</p> : null}
        <Link
          href="/parts"
          className="inline-flex min-h-12 items-center justify-center rounded-md bg-primary px-4 font-semibold text-primary-foreground"
        >
          {t("toParts")}
        </Link>
      </div>
    );
  }

  return (
    <KeptForm action={formAction} className="grid gap-4">
      <div className="grid gap-2">
        <Label htmlFor="file">{t("file")}</Label>
        <input
          id="file"
          type="file"
          accept=".csv,text/csv,text/plain"
          aria-describedby="file-hint"
          onChange={(e) => void onFile(e.target.files?.[0])}
          className="min-h-12 w-full min-w-0 rounded-md border border-input bg-card p-2 text-base file:me-3 file:min-h-10 file:rounded-sm file:border-0 file:bg-primary file:px-3 file:font-semibold file:text-primary-foreground"
        />
        <p id="file-hint" className="text-sm text-muted-foreground">
          {t("fileHint", { max: MAX_IMPORT_ROWS })}
        </p>
      </div>
      <input type="hidden" name="csv" value={csv} />

      {plan ? (
        <section aria-live="polite" className="grid gap-3 rounded-md border bg-card p-3">
          <p className="font-semibold">{t("willAdd", { count: plan.rows.length })}</p>
          {plan.rows.length > 0 ? (
            <ul className="grid gap-1 text-sm">
              {plan.rows.slice(0, 5).map((r) => (
                <li key={r.line} className="grid grid-cols-[minmax(0,1fr)_auto] gap-3">
                  <span className="truncate">
                    {r.name}
                    {r.sku ? <span className="text-muted-foreground"> · {r.sku}</span> : null}
                  </span>
                  <span className="num text-muted-foreground">
                    {formatBirr(r.price, locale)}
                    {r.openingQty ? ` · ${t("qtyShort", { qty: r.openingQty })}` : ""}
                  </span>
                </li>
              ))}
              {plan.rows.length > 5 ? (
                <li className="text-muted-foreground">{t("andMore", { count: plan.rows.length - 5 })}</li>
              ) : null}
            </ul>
          ) : null}
          {plan.tooMany ? <p className="text-sm text-warn">{t("tooMany", { max: MAX_IMPORT_ROWS })}</p> : null}
          {plan.problems.length > 0 ? (
            <div className="grid gap-1">
              <p className="text-sm font-semibold text-warn">{t("willSkip", { count: plan.problems.length })}</p>
              <ul className="grid gap-0.5 text-sm">
                {plan.problems.slice(0, 20).map((p) => (
                  <li key={p.line}>{t("problemLine", { line: p.line, reason: t(`problem_${p.problem}`) })}</li>
                ))}
                {plan.problems.length > 20 ? (
                  <li className="text-muted-foreground">{t("andMore", { count: plan.problems.length - 20 })}</li>
                ) : null}
              </ul>
            </div>
          ) : null}
          {plan.columns.qty < 0 && plan.rows.length > 0 ? (
            <p className="text-sm text-muted-foreground">{t("noQtyColumn")}</p>
          ) : null}
        </section>
      ) : null}

      {fileError || state?.error ? (
        <p role="alert" className="flex items-start gap-2 text-destructive">
          <TriangleAlert className="mt-0.5 size-5 shrink-0" aria-hidden />
          {t(fileError ?? state?.error ?? "errorSave")}
        </p>
      ) : null}

      <Button type="submit" size="lg" disabled={pending || !plan || plan.rows.length === 0} aria-busy={pending}>
        <FileUp className="size-5" aria-hidden />
        {plan && plan.rows.length > 0 ? t("add", { count: plan.rows.length }) : t("addNone")}
      </Button>
    </KeptForm>
  );
}

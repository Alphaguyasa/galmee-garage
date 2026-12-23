import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft, TriangleAlert } from "lucide-react";
import { getLocale, getTranslations } from "next-intl/server";
import { receiveStockAction } from "@/actions/garage";
import { countStockAction, setPartActiveAction, updatePartAction } from "@/actions/part";
import { ListRow, ListSheet } from "@/components/galmee/list-row";
import { StatusBadge } from "@/components/galmee/status-badge";
import { ActionForm } from "@/components/garage/action-form";
import { SelectField } from "@/components/garage/fields";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { Locale } from "@/i18n/config";
import { clockLabel, minutesOn } from "@/lib/bays";
import { formatEthiopianDate } from "@/lib/ethiopian-date";
import { addisDay } from "@/lib/galmee/eth-calendar";
import { formatBirr } from "@/lib/money";
import { COUNT_REASONS } from "@/lib/stock-count";
import { getPart, listMovements } from "@/server/dal/part";
import { getSession } from "@/server/dal/session";
import { uuidParam } from "@/server/validation";

/** The reasons this app and the shared functions write; anything else is shown as it stands. */
const REASONS = ["job", "job_reversal", "receive", "demo", ...COUNT_REASONS] as const;
type Reason = (typeof REASONS)[number];
const isReason = (r: string | null): r is Reason => (REASONS as readonly string[]).includes(r ?? "");

/** One part: its price and stock, putting both right, and where every piece came from and went. */
export default async function PartPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!uuidParam.safeParse(id).success) notFound();
  const locale = (await getLocale()) as Locale;
  const [part, movements, { profile }, t, tList] = await Promise.all([getPart(id, locale), listMovements(id), getSession(), getTranslations("part"), getTranslations("partsPage")]);
  if (!part) notFound();
  const canManage = profile.role !== "staff";
  const low = part.active && part.onHand <= part.reorderLevel;
  return (
    <div className="grid gap-5">
      <Link href="/parts" className="inline-flex min-h-11 items-center gap-1 justify-self-start underline underline-offset-4">
        <ChevronLeft aria-hidden className="size-4" />
        {tList("title")}
      </Link>
      <header className="grid gap-1">
        <h1 className="text-[1.5625rem] leading-tight font-bold break-words">{part.name}</h1>
        {part.sku ? <p className="num text-sm text-muted-foreground">{part.sku}</p> : null}
        <p className="num text-lg font-bold">{formatBirr(part.price, locale)}</p>
        <p className="num flex flex-wrap items-center gap-2">
          {tList("onHand")}: {part.onHand} {part.unit}
          {low ? (
            <StatusBadge tone="warn" icon={TriangleAlert}>
              {tList("low")}
            </StatusBadge>
          ) : null}
        </p>
        {!part.active ? <p className="text-sm">{t("switchedOff")}</p> : null}
      </header>

      {canManage ? (
        <div className="grid gap-3 md:max-w-md">
          {part.active ? (
            <details className="rounded-md border bg-card p-3">
              <summary className="flex min-h-10 cursor-pointer items-center font-semibold">{tList("receive")}</summary>
              <ActionForm action={receiveStockAction} submitLabel={tList("receive")} doneLabel={tList("received")} className="grid gap-3 pt-2">
                <input type="hidden" name="item" value={part.id} />
                <div className="grid grid-cols-2 gap-3">
                  <div className="grid content-start gap-2">
                    <Label htmlFor="receive-qty">{tList("receiveQty")}</Label>
                    <Input id="receive-qty" name="qty" inputMode="decimal" required />
                  </div>
                  <div className="grid content-start gap-2">
                    <Label htmlFor="receive-cost">{tList("cost")}</Label>
                    <Input id="receive-cost" name="cost" inputMode="decimal" required defaultValue={part.cost} />
                  </div>
                </div>
              </ActionForm>
            </details>
          ) : null}

          <details className="rounded-md border bg-card p-3">
            <summary className="flex min-h-10 cursor-pointer items-center font-semibold">{t("edit")}</summary>
            <ActionForm key={JSON.stringify(part)} action={updatePartAction} submitLabel={t("save")} doneLabel={t("saved")} className="grid gap-3 pt-2">
              <input type="hidden" name="item" value={part.id} />
              <p className="text-sm text-muted-foreground">{t("editHint")}</p>
              <div className="grid gap-2">
                <Label htmlFor="part-name">{tList("name")}</Label>
                <Input id="part-name" name="name" required minLength={2} maxLength={120} defaultValue={part.name} autoComplete="off" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="grid content-start gap-2">
                  <Label htmlFor="part-price">{tList("price")}</Label>
                  <Input id="part-price" name="price" inputMode="decimal" required defaultValue={part.price} />
                </div>
                <div className="grid content-start gap-2">
                  <Label htmlFor="part-cost">{tList("cost")}</Label>
                  <Input id="part-cost" name="cost" inputMode="decimal" required defaultValue={part.cost} />
                </div>
                <div className="grid content-start gap-2">
                  <Label htmlFor="part-reorder">{tList("reorder")}</Label>
                  <Input id="part-reorder" name="reorder" inputMode="decimal" required defaultValue={part.reorderLevel} />
                </div>
                <div className="grid content-start gap-2">
                  <Label htmlFor="part-unit">{tList("unit")}</Label>
                  <Input id="part-unit" name="unit" required maxLength={12} defaultValue={part.unit} autoComplete="off" />
                </div>
              </div>
              <div className="grid gap-2">
                <Label htmlFor="part-sku">{tList("sku")}</Label>
                <Input id="part-sku" name="sku" maxLength={40} defaultValue={part.sku ?? ""} autoComplete="off" />
              </div>
            </ActionForm>
          </details>

          <details className="rounded-md border bg-card p-3">
            <summary className="flex min-h-10 cursor-pointer items-center font-semibold">{t("count")}</summary>
            <ActionForm key={part.onHand} action={countStockAction} submitLabel={t("countSave")} doneLabel={t("saved")} className="grid gap-3 pt-2">
              <input type="hidden" name="item" value={part.id} />
              <input type="hidden" name="expected" value={part.onHand} />
              <p className="text-sm text-muted-foreground">{t("countHint", { onHand: part.onHand, unit: part.unit })}</p>
              <div className="grid gap-2">
                <Label htmlFor="counted">{t("counted")}</Label>
                <Input id="counted" name="counted" inputMode="decimal" required autoComplete="off" />
              </div>
              <SelectField name="reason" label={t("why")} options={COUNT_REASONS.map((r) => ({ value: r, label: t(`reason.${r}`) }))} />
            </ActionForm>
          </details>

          <details className="rounded-md border bg-card p-3">
            <summary className="flex min-h-10 cursor-pointer items-center font-semibold">{part.active ? t("switchOff") : t("switchOn")}</summary>
            <ActionForm action={setPartActiveAction} submitLabel={part.active ? t("switchOff") : t("switchOn")} variant="outline" className="grid gap-3 pt-2">
              <input type="hidden" name="item" value={part.id} />
              <input type="hidden" name="active" value={String(!part.active)} />
              <p className="text-sm text-muted-foreground">{part.active ? t("switchOffHint") : t("switchedOff")}</p>
            </ActionForm>
          </details>
        </div>
      ) : null}

      <section className="grid gap-2 md:max-w-xl" aria-labelledby="moves-title">
        <h2 id="moves-title" className="text-lg font-semibold">{t("movements")}</h2>
        {movements.rows.length === 0 ? (
          <p className="text-muted-foreground">{t("noMovements")}</p>
        ) : (
          <ListSheet>
            {movements.rows.map((m) => {
              const day = addisDay(new Date(m.at));
              return (
                <ListRow
                  key={m.id}
                  title={isReason(m.reason) ? t(`reason.${m.reason}`) : (m.reason ?? t("reason.counted"))}
                  sub={
                    <>
                      {m.job ? (
                        <Link href={`/jobs/${m.job.id}`} className="inline-flex min-h-8 items-center justify-self-start underline underline-offset-4">
                          {t("onJob", { no: m.job.jobNo, plate: m.job.plate })}
                        </Link>
                      ) : null}
                      <span className="num">
                        {formatEthiopianDate(day, locale, { withEra: false })}, {clockLabel(minutesOn(day, m.at, m.at).from, locale)}
                        {m.byName ? ` · ${m.byName}` : ""}
                      </span>
                    </>
                  }
                  right={
                    <span className="num font-semibold whitespace-nowrap">
                      {m.change > 0 ? "+" : m.change < 0 ? "−" : ""}
                      {Math.abs(m.change)} {part.unit}
                    </span>
                  }
                />
              );
            })}
          </ListSheet>
        )}
        {movements.more ? <p className="text-sm text-muted-foreground">{t("lastOnly", { count: movements.rows.length })}</p> : null}
      </section>
    </div>
  );
}

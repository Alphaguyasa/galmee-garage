import { randomUUID } from "node:crypto";
import { useTranslations } from "next-intl";
import { Ban, CircleCheck, CircleX, Hourglass, type LucideIcon } from "lucide-react";
import { cancelApprovalAction, logApprovalAction, putApprovalOnJobAction } from "@/actions/approvals";
import { ActionForm } from "@/components/garage/action-form";
import { SelectField } from "@/components/garage/fields";
import { StatusBadge } from "@/components/galmee/status-badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { Locale } from "@/i18n/config";
import { freeLines, isOnJob, type Approval, type ApprovalStatus } from "@/lib/approvals";
import { clockLabel, minutesOn } from "@/lib/bays";
import { formatEthiopianDate } from "@/lib/ethiopian-date";
import { addisDay } from "@/lib/galmee/eth-calendar";
import { formatBirr } from "@/lib/money";

const LOOK: Record<ApprovalStatus, { tone: "ok" | "warn" | "neutral"; icon: LucideIcon; label: "yes" | "no" | "cancelled" | "pending" | "expired" }> = {
  approved: { tone: "ok", icon: CircleCheck, label: "yes" },
  declined: { tone: "warn", icon: CircleX, label: "no" },
  cancelled: { tone: "neutral", icon: Ban, label: "cancelled" },
  pending: { tone: "neutral", icon: Hourglass, label: "pending" },
  expired: { tone: "neutral", icon: Hourglass, label: "expired" },
};

type Lines = { parts: { id: string; name: string }[]; labour: { id: string; description: string }[] };

/** Extra work the customer was asked about: the answers so far, and a form to write down the next one. */
export function ApprovalsSection({
  jobId,
  approvals,
  lines,
  open,
  canManage,
  locale,
}: {
  jobId: string;
  approvals: Approval[];
  lines: Lines;
  open: boolean;
  canManage: boolean;
  locale: Locale;
}) {
  const t = useTranslations("approvals");
  if (!open && approvals.length === 0) return null;
  const free = freeLines(approvals, lines);
  return (
    <section className="grid grid-cols-1 gap-2 md:max-w-xl" aria-labelledby="approvals-title">
      <h2 id="approvals-title" className="text-lg font-semibold">{t("title")}</h2>
      {open ? <p className="text-sm text-muted-foreground">{t("hint")}</p> : null}
      {approvals.length === 0 ? (
        <p className="text-muted-foreground">{t("none")}</p>
      ) : (
        <ul>
          {approvals.map((a) => {
            const look = LOOK[a.status];
            const day = addisDay(new Date(a.createdAt));
            const at = {
              note: a.note ?? "",
              date: formatEthiopianDate(day, locale, { withEra: false }),
              time: clockLabel(minutesOn(day, a.createdAt, a.createdAt).from, locale),
            };
            const live = a.status !== "cancelled";
            const onJob = isOnJob(a, lines);
            return (
              <li key={a.id} className="grid gap-2 border-b py-3">
                <div className="flex items-start justify-between gap-3">
                  <span className={`min-w-0 font-medium break-words ${live ? "" : "line-through"}`}>{a.body}</span>
                  <span className={`num shrink-0 font-medium whitespace-nowrap ${live ? "" : "line-through"}`}>{formatBirr(a.amount, locale)}</span>
                </div>
                <p className="flex flex-wrap gap-2">
                  <StatusBadge tone={look.tone} icon={look.icon}>{t(look.label)}</StatusBadge>
                  {a.status === "approved" && (open || onJob) ? (
                    <StatusBadge tone={onJob ? "ok" : "warn"} icon={onJob ? CircleCheck : Hourglass} className="whitespace-normal">
                      {t(onJob ? "onJob" : "notOnJob")}
                    </StatusBadge>
                  ) : null}
                </p>
                <p className="text-sm break-words text-muted-foreground">{a.byName ? t("by", { ...at, name: a.byName }) : t("byNobody", at)}</p>
                {open && a.status === "approved" && !onJob ? (
                  <details>
                    <summary className="flex min-h-11 w-fit cursor-pointer items-center text-primary underline underline-offset-4">
                      {t("putOnJob")}
                      <span className="sr-only">: {a.body}</span>
                    </summary>
                    <ActionForm action={putApprovalOnJobAction} submitLabel={t("putOnJob")} variant="outline">
                      <input type="hidden" name="job" value={jobId} />
                      <input type="hidden" name="id" value={a.id} />
                      <input type="hidden" name="clientRef" value={randomUUID()} />
                      <SelectField
                        id={`line-${a.id}`}
                        name="line"
                        label={t("line")}
                        options={[
                          { value: "new", label: t("newLabour", { amount: formatBirr(a.amount, locale) }) },
                          ...free.parts.map((p) => ({ value: `part:${p.id}`, label: t("partLine", { name: p.name }) })),
                          ...free.labour.map((l) => ({ value: `labour:${l.id}`, label: t("labourLine", { name: l.description }) })),
                        ]}
                      />
                    </ActionForm>
                  </details>
                ) : null}
                {canManage && live ? (
                  <ActionForm action={cancelApprovalAction} submitLabel={t("cancel")} variant="outline" className="grid w-fit gap-2">
                    <input type="hidden" name="job" value={jobId} />
                    <input type="hidden" name="id" value={a.id} />
                  </ActionForm>
                ) : null}
              </li>
            );
          })}
        </ul>
      )}
      {open ? (
        <details className="rounded-md border bg-card px-4">
          <summary className="flex min-h-12 cursor-pointer items-center font-medium">{t("add")}</summary>
          <ActionForm action={logApprovalAction} submitLabel={t("save")} className="grid gap-3 pb-4">
            <input type="hidden" name="job" value={jobId} />
            <input type="hidden" name="clientRef" value={randomUUID()} />
            <div className="grid gap-2">
              <Label htmlFor="approval-body">{t("body")}</Label>
              <Input id="approval-body" name="body" required minLength={3} maxLength={200} placeholder={t("bodyPlaceholder")} autoComplete="off" />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="approval-amount">{t("amount")}</Label>
              <Input id="approval-amount" name="amount" inputMode="decimal" pattern="[0-9]+([.][0-9]{1,2})?" required autoComplete="off" />
            </div>
            <fieldset className="grid gap-1">
              <legend className="mb-1 text-sm font-medium">{t("answer")}</legend>
              {(["yes", "no"] as const).map((v) => (
                <label key={v} className="flex min-h-11 items-center gap-3">
                  <input type="radio" name="answer" value={v} required className="size-5 accent-primary" />
                  {t(v === "yes" ? "answerYes" : "answerNo")}
                </label>
              ))}
            </fieldset>
            <div className="grid gap-2">
              <Label htmlFor="approval-note">{t("note")}</Label>
              <Input id="approval-note" name="note" required minLength={2} maxLength={200} placeholder={t("notePlaceholder")} autoComplete="off" />
            </div>
          </ActionForm>
        </details>
      ) : null}
    </section>
  );
}

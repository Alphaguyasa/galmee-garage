import { getTranslations } from "next-intl/server";
import { removeServicePlanAction, saveServicePlanAction } from "@/actions/garage";
import { ActionForm } from "@/components/garage/action-form";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { Locale } from "@/i18n/config";
import { formatEthiopianDate } from "@/lib/ethiopian-date";
import { monthsUntilKm, type KmEstimate } from "@/lib/km-estimate";
import { serviceState } from "@/lib/service-plan";
import type { ServicePlanDTO } from "@/server/dal/garage";
import { ServiceStateTag } from "./service-state-tag";

/** "Next service" wording: a date, a km reading, or both. */
export async function nextServiceText(plan: ServicePlanDTO, locale: Locale): Promise<string | null> {
  const t = await getTranslations("service");
  const date = plan.nextDate ? formatEthiopianDate(plan.nextDate, locale, { withEra: false }) : null;
  const km = plan.nextKm != null ? plan.nextKm.toLocaleString("en-US") : null;
  if (date && km) return t("both", { date, km });
  if (date) return t("nextDate", { date });
  if (km) return t("nextKm", { km });
  return null;
}

/** On the car's page: the plan, last and next service, and (owner/manager) the form to set it. */
export async function ServicePlanSection({
  vehicleId,
  plan,
  canEdit,
  locale,
  today,
  kmEstimate = null,
}: {
  vehicleId: string;
  plan: ServicePlanDTO | null;
  canEdit: boolean;
  locale: Locale;
  today: string;
  /** From the car's odometer readings; when given, the km service gets an "in about N months". */
  kmEstimate?: KmEstimate | null;
}) {
  const t = await getTranslations("service");
  const kmMonths = plan?.nextKm != null && kmEstimate ? monthsUntilKm(plan.nextKm, kmEstimate) : null;
  const next = plan ? await nextServiceText(plan, locale) : null;
  return (
    <section aria-labelledby="service-plan" className="grid gap-3 rounded-md border bg-card p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="service-plan" className="font-semibold">
          {t("title")}
        </h2>
        {plan ? <ServiceStateTag state={serviceState(plan, today)} /> : null}
      </div>
      {plan ? (
        <div className="grid gap-1 text-sm">
          {plan.lastDate ? (
            <p>
              {t("last", {
                date: formatEthiopianDate(plan.lastDate, locale, { withEra: false }),
                km: plan.lastKm != null ? t("lastKm", { km: plan.lastKm.toLocaleString("en-US") }) : "",
              })}
            </p>
          ) : (
            <p className="text-muted-foreground">{t("noLast")}</p>
          )}
          {next ? <p className="font-semibold">{t("next", { when: next })}</p> : null}
          {plan.nextKm != null && plan.currentKm != null ? (
            <p className="num text-muted-foreground">{t("nowKm", { km: plan.currentKm.toLocaleString("en-US") })}</p>
          ) : null}
          {kmMonths !== null && Number.isFinite(kmMonths) && serviceState(plan, today) !== "due" ? (
            <p className="text-muted-foreground">{kmMonths === 0 ? t("kmDueNow") : t("kmInMonths", { months: kmMonths })}</p>
          ) : null}
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">{t("none")}</p>
      )}
      {canEdit ? (
        <>
          <ActionForm action={saveServicePlanAction} submitLabel={t("save")} doneLabel={t("saved")} variant="outline">
            <input type="hidden" name="vehicle" value={vehicleId} />
            <div className="grid grid-cols-2 gap-3">
              <div className="grid gap-1.5">
                <Label htmlFor="everyKm">{t("everyKm")}</Label>
                <Input id="everyKm" name="everyKm" inputMode="numeric" autoComplete="off" className="num" defaultValue={plan?.everyKm ?? ""} placeholder="5000" />
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="everyMonths">{t("everyMonths")}</Label>
                <Input id="everyMonths" name="everyMonths" inputMode="numeric" autoComplete="off" className="num" defaultValue={plan?.everyMonths ?? ""} placeholder="6" />
              </div>
            </div>
            <p className="text-sm text-muted-foreground">{t("hint")}</p>
          </ActionForm>
          {plan ? (
            <ActionForm action={removeServicePlanAction} submitLabel={t("remove")} doneLabel={t("removed")} variant="outline">
              <input type="hidden" name="vehicle" value={vehicleId} />
            </ActionForm>
          ) : null}
        </>
      ) : null}
    </section>
  );
}

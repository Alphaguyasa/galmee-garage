import { useTranslations } from "next-intl";
import { setPartCostAction } from "@/actions/garage";
import { ActionForm } from "@/components/garage/action-form";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { Locale } from "@/i18n/config";
import { formatBirr } from "@/lib/money";

/** Under a part line, for owner and manager: what the part cost, and a small form to correct it. */
export function PartCost({
  jobId,
  part,
  locked,
  locale,
}: {
  jobId: string;
  part: { id: string; name: string; unitCost: number; costKept: boolean };
  locked: boolean;
  locale: Locale;
}) {
  const t = useTranslations("margin");
  const cost = formatBirr(part.unitCost, locale);
  const inputId = `cost-${part.id}`;
  return (
    <div className="mt-1 text-sm text-muted-foreground">
      <p className="num">{part.unitCost > 0 ? t(part.costKept ? "costKept" : "costToday", { cost }) : t("costNone")}</p>
      {locked ? null : (
        <details>
          <summary className="flex min-h-11 w-fit cursor-pointer items-center text-primary underline underline-offset-4">
            {t("setCost")}
            <span className="sr-only">: {part.name}</span>
          </summary>
          {/* The key closes the loop: once the new cost is on the page, the field starts from it. */}
          <ActionForm key={part.unitCost} action={setPartCostAction} submitLabel={t("saveCost")} variant="outline" className="grid gap-2 pb-2">
            <input type="hidden" name="job" value={jobId} />
            <input type="hidden" name="id" value={part.id} />
            <Label htmlFor={inputId}>{t("costEach")}</Label>
            <Input id={inputId} name="cost" inputMode="decimal" required defaultValue={part.unitCost > 0 ? part.unitCost : ""} autoComplete="off" />
          </ActionForm>
        </details>
      )}
    </div>
  );
}

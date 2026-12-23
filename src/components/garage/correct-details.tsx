import { useTranslations } from "next-intl";
import { changeOwnerAction, updateCustomerAction, updateVehicleAction } from "@/actions/records";
import { ActionForm } from "@/components/garage/action-form";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const box = "rounded-md border bg-card p-3 md:max-w-md";
const summary = "flex min-h-10 cursor-pointer items-center font-semibold";

function Field({ id, name, label, ...input }: { id: string; name: string; label: string } & Omit<React.ComponentProps<typeof Input>, "id" | "name">) {
  return (
    <div className="grid content-start gap-2">
      <Label htmlFor={id}>{label}</Label>
      <Input id={id} name={name} autoComplete="off" {...input} />
    </div>
  );
}

/** Owner and manager: a name or phone that was taken down wrong. Reminders and "ready" messages go to this phone. */
export function CorrectCustomer({ customer }: { customer: { id: string; name: string; phone: string | null } }) {
  const t = useTranslations("correct");
  const tNew = useTranslations("newJob");
  return (
    <details className={box}>
      <summary className={summary}>{t("customer")}</summary>
      <ActionForm key={`${customer.name} ${customer.phone}`} action={updateCustomerAction} submitLabel={t("save")} doneLabel={t("saved")} className="grid gap-3 pt-2">
        <input type="hidden" name="id" value={customer.id} />
        <Field id="fix-name" name="name" label={tNew("customerName")} defaultValue={customer.name} required minLength={2} maxLength={120} />
        <Field id="fix-phone" name="phone" label={tNew("customerPhone")} type="tel" inputMode="tel" defaultValue={customer.phone ?? ""} />
      </ActionForm>
    </details>
  );
}

export type VehicleDetails = { id: string; plate: string; make: string | null; model: string | null; year: number | null; color: string | null; notes: string | null };

/** Owner and manager: the car's own details, and handing it to a new owner when it was sold. */
export function CorrectVehicle({ vehicle }: { vehicle: VehicleDetails }) {
  const t = useTranslations("correct");
  const tNew = useTranslations("newJob");
  return (
    <>
      <details className={box}>
        <summary className={summary}>{t("vehicle")}</summary>
        <ActionForm key={JSON.stringify(vehicle)} action={updateVehicleAction} submitLabel={t("save")} doneLabel={t("saved")} className="grid gap-3 pt-2">
          <input type="hidden" name="id" value={vehicle.id} />
          <Field id="fix-plate" name="plate" label={tNew("plate")} defaultValue={vehicle.plate} required minLength={2} maxLength={20} autoCapitalize="characters" />
          <div className="grid grid-cols-2 gap-3">
            <Field id="fix-make" name="make" label={tNew("make")} defaultValue={vehicle.make ?? ""} maxLength={60} />
            <Field id="fix-model" name="model" label={tNew("model")} defaultValue={vehicle.model ?? ""} maxLength={60} />
            <Field id="fix-year" name="year" label={t("year")} inputMode="numeric" defaultValue={vehicle.year ?? ""} maxLength={4} />
            <Field id="fix-color" name="color" label={t("color")} defaultValue={vehicle.color ?? ""} maxLength={40} />
          </div>
          <Field id="fix-notes" name="notes" label={t("notes")} defaultValue={vehicle.notes ?? ""} maxLength={400} placeholder={t("notesPlaceholder")} />
        </ActionForm>
      </details>
      <details className={box}>
        <summary className={summary}>{t("newOwner")}</summary>
        <ActionForm action={changeOwnerAction} submitLabel={t("changeOwner")} doneLabel={t("saved")} className="grid gap-3 pt-2">
          <p className="text-sm text-muted-foreground">{t("newOwnerHint")}</p>
          <input type="hidden" name="id" value={vehicle.id} />
          <Field id="owner-name" name="name" label={tNew("customerName")} required minLength={2} maxLength={120} />
          <Field id="owner-phone" name="phone" label={tNew("customerPhone")} type="tel" inputMode="tel" required />
        </ActionForm>
      </details>
    </>
  );
}

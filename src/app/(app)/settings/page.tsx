import Link from "next/link";
import { redirect } from "next/navigation";
import { BarChart3, CalendarClock, CarFront, CreditCard, FileUp, Send, Users, Warehouse } from "lucide-react";
import { getLocale, getTranslations } from "next-intl/server";
import { addMechanicAction, resetDemoAction, setMechanicActiveAction, updateMechanicAction } from "@/actions/garage";
import { addBayAction, setBayActiveAction, renameBayAction } from "@/actions/bays";
import { ActionForm } from "@/components/garage/action-form";
import { buttonVariants } from "@/components/ui/button";
import { subscriptionStrings } from "@/lib/galmee/billing-payments";
import { DEMO_TENANT } from "@/lib/demo";
import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { listBays } from "@/server/dal/bays";
import { listMechanics } from "@/server/dal/garage";
import { getSession } from "@/server/dal/session";

export default async function SettingsPage() {
  const { profile, tenant } = await getSession();
  if (profile.role === "staff") redirect("/");
  const [t, tReports, tService, tImport, tBays, mechanics, bays, locale, tQuiet] = await Promise.all([
    getTranslations("settings"),
    getTranslations("reports"),
    getTranslations("service"),
    getTranslations("vehicleImport"),
    getTranslations("bays"),
    listMechanics(false),
    listBays(false),
    getLocale(),
    getTranslations("quiet"),
  ]);
  const tTelegram = await getTranslations("telegram");

  return (
    <div className="grid max-w-md grid-cols-1 gap-5">
      <h1 className="text-[1.5625rem] leading-tight font-bold">{t("title")}</h1>
      <Link href="/reports" className={cn(buttonVariants({ variant: "outline", size: "lg" }), "h-auto min-h-12 justify-start bg-card py-3 text-left whitespace-normal")}>
        <BarChart3 aria-hidden />
        {tReports("link")}
      </Link>
      <Link href="/vehicles/service" className={cn(buttonVariants({ variant: "outline", size: "lg" }), "h-auto min-h-12 justify-start bg-card py-3 text-left whitespace-normal")}>
        <CalendarClock aria-hidden />
        {tService("listLink")}
      </Link>
      <Link href="/vehicles/quiet" prefetch={false} className={cn(buttonVariants({ variant: "outline", size: "lg" }), "h-auto min-h-12 justify-start bg-card py-3 text-left whitespace-normal")}>
        <CarFront aria-hidden />
        {tQuiet("link")}
      </Link>
      <Link href="/staff" className={cn(buttonVariants({ variant: "outline", size: "lg" }), "h-auto min-h-12 justify-start bg-card py-3 text-left whitespace-normal")}>
        <Users aria-hidden />
        {t("staffLink")}
      </Link>
      <Link href="/telegram" prefetch={false} className={cn(buttonVariants({ variant: "outline", size: "lg" }), "h-auto min-h-12 justify-start bg-card py-3 text-left whitespace-normal")}>
        <Send aria-hidden />
        {tTelegram("link")}
      </Link>
      <Link href="/vehicles/import" className={cn(buttonVariants({ variant: "outline", size: "lg" }), "h-auto min-h-12 justify-start bg-card py-3 text-left whitespace-normal")}>
        <FileUp aria-hidden />
        {tImport("link")}
      </Link>
      <Link href="/subscription" className={cn(buttonVariants({ variant: "outline", size: "lg" }), "h-auto min-h-12 justify-start bg-card py-3 text-left whitespace-normal")}>
        <CreditCard aria-hidden />
        {subscriptionStrings(locale).title}
      </Link>
      {profile.role === "owner" && tenant.name === DEMO_TENANT ? (
        <section className="grid grid-cols-1 gap-2 rounded-md border bg-card p-4">
          <h2 className="text-lg font-semibold">{t("resetTitle")}</h2>
          <p className="text-sm text-muted-foreground">{t("resetHint")}</p>
          <details>
            <summary className="inline-flex min-h-10 cursor-pointer items-center font-medium underline underline-offset-4">{t("reset")}</summary>
            <ActionForm action={resetDemoAction} submitLabel={t("resetConfirm")} doneLabel={t("resetDone")} variant="destructive" />
          </details>
        </section>
      ) : null}
      <section className="grid gap-2">
        <h2 className="text-lg font-semibold">{t("mechanics")}</h2>
        {mechanics.length === 0 ? (
          <p className="text-muted-foreground">{t("noMechanics")}</p>
        ) : (
          <ul>
            {mechanics.map((m) => (
              <li key={m.id} className="border-b py-2">
                <div className="flex items-center justify-between gap-3">
                <span className="min-w-0">
                  <span className="block truncate font-medium">{m.name}</span>
                  <span className="num text-sm text-muted-foreground">{m.active ? m.phone : t("inactive")}</span>
                </span>
                <ActionForm action={setMechanicActiveAction} submitLabel={m.active ? t("deactivate") : t("activate")} variant="outline" className="inline">
                  <input type="hidden" name="mechanic" value={m.id} />
                  <input type="hidden" name="active" value={m.active ? "false" : "true"} />
                </ActionForm>
                </div>
                <details>
                  <summary className="inline-flex min-h-11 cursor-pointer items-center text-sm font-semibold underline underline-offset-4">
                    {t("change")}
                    <span className="sr-only"> ({m.name})</span>
                  </summary>
                  <ActionForm key={`${m.name}|${m.phone}`} action={updateMechanicAction} submitLabel={t("save")} doneLabel={t("saved")} variant="outline">
                    <input type="hidden" name="mechanic" value={m.id} />
                    <div className="grid gap-2">
                      <Label htmlFor={`name-${m.id}`}>{t("name")}</Label>
                      <Input id={`name-${m.id}`} name="name" required maxLength={120} autoComplete="off" defaultValue={m.name} />
                    </div>
                    <div className="grid gap-2">
                      <Label htmlFor={`phone-${m.id}`}>{t("phone")}</Label>
                      <Input id={`phone-${m.id}`} name="phone" type="tel" inputMode="tel" autoComplete="off" maxLength={16} defaultValue={m.phone ?? ""} />
                    </div>
                  </ActionForm>
                </details>
              </li>
            ))}
          </ul>
        )}
        <ActionForm action={addMechanicAction} submitLabel={t("add")} doneLabel={t("added")}>
          <div className="grid gap-2">
            <Label htmlFor="name">{t("name")}</Label>
            <Input id="name" name="name" required maxLength={120} autoComplete="off" />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="phone">{t("phone")}</Label>
            <Input id="phone" name="phone" type="tel" inputMode="tel" autoComplete="off" maxLength={16} />
          </div>
        </ActionForm>
      </section>
      <section id="bays" className="grid scroll-mt-20 gap-2">
        <h2 className="text-lg font-semibold">{tBays("setupTitle")}</h2>
        <p className="text-sm text-muted-foreground">{tBays("setupHint")}</p>
        {bays.length > 0 ? (
          <>
            <ul>
              {bays.map((b) => (
                <li key={b.id} className="border-b py-2">
                  <div className="flex items-center justify-between gap-3">
                  <span className="min-w-0">
                    <span className="block font-medium break-words">{b.name}</span>
                    {b.active ? null : <span className="text-sm text-muted-foreground">{tBays("off")}</span>}
                  </span>
                  <ActionForm action={setBayActiveAction} submitLabel={b.active ? tBays("switchOff") : tBays("switchOn")} variant="outline" className="inline">
                    <input type="hidden" name="bay" value={b.id} />
                    <input type="hidden" name="active" value={b.active ? "false" : "true"} />
                  </ActionForm>
                  </div>
                  <details>
                    <summary className="inline-flex min-h-11 cursor-pointer items-center text-sm font-semibold underline underline-offset-4">
                      {t("change")}
                      <span className="sr-only"> ({b.name})</span>
                    </summary>
                    <ActionForm key={b.name} action={renameBayAction} submitLabel={t("save")} doneLabel={t("saved")} variant="outline">
                      <input type="hidden" name="bay" value={b.id} />
                      <div className="grid gap-2">
                        <Label htmlFor={`bay-${b.id}`}>{tBays("name")}</Label>
                        <Input id={`bay-${b.id}`} name="bayName" required maxLength={40} autoComplete="off" defaultValue={b.name} />
                      </div>
                    </ActionForm>
                  </details>
                </li>
              ))}
            </ul>
            <Link href="/bays" className={cn(buttonVariants({ variant: "outline", size: "lg" }), "bg-card")}>
              <Warehouse aria-hidden />
              {tBays("open")}
            </Link>
          </>
        ) : null}
        <ActionForm action={addBayAction} submitLabel={tBays("add")} doneLabel={tBays("added")}>
          <div className="grid gap-2">
            <Label htmlFor="bayName">{tBays("name")}</Label>
            <Input id="bayName" name="bayName" required maxLength={40} autoComplete="off" />
          </div>
        </ActionForm>
      </section>
    </div>
  );
}

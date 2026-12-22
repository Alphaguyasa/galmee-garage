import { redirect } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { CsvDownloadButton } from "@/components/garage/csv-download-button";
import { VehicleImportForm } from "@/components/garage/vehicle-import-form";
import type { Locale } from "@/i18n/config";
import { addisToday } from "@/lib/report-range";
import { vehicleImportTemplate } from "@/lib/vehicle-import";
import { listKnownPlates } from "@/server/dal/garage";
import { getSession } from "@/server/dal/session";

/** Add the garage's cars and their owners from Excel or Google Sheets (saved as CSV). Owner and manager only. */
export default async function ImportVehiclesPage() {
  const { profile } = await getSession();
  if (profile.role === "staff") redirect("/");
  const [t, known, locale] = await Promise.all([getTranslations("vehicleImport"), listKnownPlates(), getLocale() as Promise<Locale>]);

  return (
    <div className="grid max-w-md min-w-0 gap-4">
      <h1 className="text-[1.5625rem] leading-tight font-bold">{t("title")}</h1>
      <p>{t("intro")}</p>
      <p className="text-sm text-muted-foreground">{t("format")}</p>
      <CsvDownloadButton csv={vehicleImportTemplate(locale)} fileName={t("templateFile")} label={t("template")} />
      <VehicleImportForm known={known} thisYear={Number(addisToday().slice(0, 4))} />
    </div>
  );
}

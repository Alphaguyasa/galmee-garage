import { redirect } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { CsvDownloadButton } from "@/components/garage/csv-download-button";
import type { Locale } from "@/i18n/config";
import { partImportTemplate } from "@/lib/part-import";
import { PartImportForm } from "@/components/garage/part-import-form";
import { listKnownParts } from "@/server/dal/garage";
import { getSession } from "@/server/dal/session";

/** Add a parts list from Excel or Google Sheets (saved as CSV). Owner and manager only. */
export default async function ImportPartsPage() {
  const { profile } = await getSession();
  if (profile.role === "staff") redirect("/parts");
  const [t, tParts, known, locale] = await Promise.all([
    getTranslations("partImport"),
    getTranslations("partsPage"),
    listKnownParts(),
    getLocale() as Promise<Locale>,
  ]);

  return (
    <div className="grid max-w-md min-w-0 gap-4">
      <h1 className="text-[1.5625rem] leading-tight font-bold">{t("title")}</h1>
      <p>{t("intro")}</p>
      <p className="text-sm text-muted-foreground">{t("format")}</p>
      <CsvDownloadButton csv={partImportTemplate(locale, tParts("unitDefault"))} fileName={t("templateFile")} label={t("template")} />
      <PartImportForm known={known} />
    </div>
  );
}

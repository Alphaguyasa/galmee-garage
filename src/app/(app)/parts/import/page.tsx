import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { PartImportForm } from "@/components/garage/part-import-form";
import { listKnownParts } from "@/server/dal/garage";
import { getSession } from "@/server/dal/session";

/** Add a parts list from Excel or Google Sheets (saved as CSV). Owner and manager only. */
export default async function ImportPartsPage() {
  const { profile } = await getSession();
  if (profile.role === "staff") redirect("/parts");
  const [t, known] = await Promise.all([getTranslations("partImport"), listKnownParts()]);

  return (
    <div className="grid max-w-md min-w-0 gap-4">
      <h1 className="text-[1.5625rem] leading-tight font-bold">{t("title")}</h1>
      <p>{t("intro")}</p>
      <p className="text-sm text-muted-foreground">{t("format")}</p>
      <PartImportForm known={known} />
    </div>
  );
}

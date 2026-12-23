import Link from "next/link";
import { redirect } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { getLocale, getTranslations } from "next-intl/server";
import { PartsCount } from "@/components/garage/parts-count";
import { listParts } from "@/server/dal/garage";
import { getSession } from "@/server/dal/session";

/** Counting the whole shelf: part after part, the differences saved together at the end. */
export default async function PartsCountPage() {
  const [locale, t, tParts, { profile, tenant }] = await Promise.all([getLocale(), getTranslations("partsCount"), getTranslations("partsPage"), getSession()]);
  if (profile.role === "staff") redirect("/parts");
  const parts = await listParts(locale);
  // The number in the book goes along to work out the differences; the screen does not show it before a part is counted.
  const items = parts.map((p) => ({
    id: p.id,
    name: p.name,
    names: [p.sku ?? ""],
    unit: p.unit,
    batches: [{ id: p.id, batchNo: null, qty: p.onHand, cost: p.cost, receivedAt: "" }],
  }));
  return (
    <div className="grid grid-cols-1 gap-4 md:max-w-xl">
      <Link href="/parts" className="inline-flex min-h-11 items-center gap-1 justify-self-start underline underline-offset-4">
        <ChevronLeft aria-hidden className="size-4" />
        {tParts("title")}
      </Link>
      <div className="grid gap-1">
        <h1 className="text-[1.5625rem] leading-tight font-bold">{t("title")}</h1>
        <p className="text-muted-foreground">{t("intro")}</p>
      </div>
      {items.length === 0 ? <p>{tParts("empty")}</p> : <PartsCount items={items} tenantId={tenant.id} />}
    </div>
  );
}

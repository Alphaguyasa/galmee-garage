import { useTranslations } from "next-intl";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

/** Name, phone and a note of a parts shop: to add one, and to put one right. */
export function ShopFields({ shop }: { shop?: { name: string; phone: string | null; note: string | null } }) {
  const t = useTranslations("shops");
  return (
    <>
      <div className="grid gap-2">
        <Label htmlFor="shopName">{t("name")}</Label>
        <Input id="shopName" name="shopName" required minLength={2} maxLength={120} autoComplete="off" defaultValue={shop?.name} />
      </div>
      <div className="grid gap-2">
        <Label htmlFor="shopPhone">{t("phone")}</Label>
        <Input id="shopPhone" name="shopPhone" type="tel" inputMode="tel" maxLength={16} autoComplete="off" defaultValue={shop?.phone ?? ""} />
      </div>
      <div className="grid gap-2">
        <Label htmlFor="shopNote">{t("note")}</Label>
        <Input id="shopNote" name="shopNote" maxLength={300} autoComplete="off" defaultValue={shop?.note ?? ""} aria-describedby="shop-note-hint" />
        <p id="shop-note-hint" className="text-sm text-muted-foreground">{t("noteHint")}</p>
      </div>
    </>
  );
}

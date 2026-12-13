import { useTranslations } from "next-intl";
import { CircleAlert, TrendingDown } from "lucide-react";
import { StatusBadge } from "@/components/galmee/status-badge";
import type { Locale } from "@/i18n/config";
import { formatBirr } from "@/lib/money";
import { lineMargin, partsMargin } from "@/lib/part-margin";

const pct = (share: number) => `${Math.round(share * 100)}%`;

/** Under a part line, for owner and manager: a warning when the part goes out below cost or on a thin margin. */
export function PartMarginNote({ qty, unitPrice, unitCost, locale }: { qty: number; unitPrice: number; unitCost: number; locale: Locale }) {
  const t = useTranslations("margin");
  const m = lineMargin(qty, unitPrice, unitCost);
  if (m.level === "loss") {
    return (
      <StatusBadge tone="warn" icon={TrendingDown} className="mt-1 max-w-full whitespace-normal">
        {t("loss", { cost: formatBirr(unitCost, locale) })}
      </StatusBadge>
    );
  }
  if (m.level === "thin" && m.share !== null) {
    return (
      <StatusBadge tone="warn" icon={CircleAlert} className="mt-1 max-w-full whitespace-normal">
        {t("thin", { share: pct(m.share), cost: formatBirr(unitCost, locale) })}
      </StatusBadge>
    );
  }
  return null;
}

/** Below the part lines, for owner and manager: what the parts on this job leave after paying for them. */
export function PartsMarginSummary({
  lines,
  locale,
}: {
  lines: readonly { qty: number; unitPrice: number; unitCost: number }[];
  locale: Locale;
}) {
  const t = useTranslations("margin");
  const m = partsMargin(lines);
  if (m.share === null) return m.unknown > 0 ? <p className="text-sm text-muted-foreground">{t("noCost")}</p> : null;
  return (
    <div className="grid min-w-0 gap-0.5 text-sm">
      <p className="num flex flex-wrap items-baseline justify-between gap-x-3">
        <span className="text-muted-foreground">{t("summary")}</span>
        <span className={m.amount < 0 ? "font-semibold text-warn" : "font-semibold"}>
          {formatBirr(m.amount, locale)} · {pct(m.share)}
        </span>
      </p>
      {m.unknown > 0 ? <p className="text-muted-foreground">{t("someNoCost", { count: m.unknown })}</p> : null}
    </div>
  );
}

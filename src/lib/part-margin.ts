/** A part sold this far or less above its cost (as a share of the price) is flagged as a thin margin. */
export const THIN_MARGIN = 0.1;

export type MarginLevel = "loss" | "thin" | "ok" | "unknown";

export type Margin = { amount: number; share: number | null; level: MarginLevel };

const round2 = (n: number) => Math.round(n * 100) / 100;

/**
 * Margin of one part line at the part's buying cost: what the garage keeps after paying for the part.
 * "loss" when sold below cost, "thin" under THIN_MARGIN of the price, "unknown" when no cost is recorded.
 */
export function lineMargin(qty: number, unitPrice: number, unitCost: number): Margin {
  if (!(unitCost > 0)) return { amount: 0, share: null, level: "unknown" };
  const amount = round2(qty * (unitPrice - unitCost));
  const share = unitPrice > 0 ? (unitPrice - unitCost) / unitPrice : null;
  const level: MarginLevel = unitPrice < unitCost ? "loss" : share !== null && share < THIN_MARGIN ? "thin" : "ok";
  return { amount, share, level };
}

/** Margin on all part lines of a job (lines without a cost left out), and how many lines need a look. */
export function partsMargin(lines: readonly { qty: number; unitPrice: number; unitCost: number }[]) {
  let amount = 0;
  let sales = 0;
  let flagged = 0;
  let unknown = 0;
  for (const l of lines) {
    const m = lineMargin(l.qty, l.unitPrice, l.unitCost);
    if (m.level === "unknown") {
      unknown++;
      continue;
    }
    amount += m.amount;
    sales += l.qty * l.unitPrice;
    if (m.level !== "ok") flagged++;
  }
  return { amount: round2(amount), share: sales > 0 ? amount / sales : null, flagged, unknown };
}

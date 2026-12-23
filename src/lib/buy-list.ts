/** Days of work a new order should cover, when it is known how fast the part goes. */
const COVER_DAYS = 30;
/** A message longer than this is a file, not a message. */
export const MAX_BUY_LINES = 60;

type BuyPart = { name: string; sku: string | null; unit: string; onHand: number; reorderLevel: number };

/** How many to ask for: enough for a month of jobs, and at least up to twice the reorder level. Always whole and at least 1. */
export function orderQty(part: Pick<BuyPart, "onHand" | "reorderLevel">, perDay = 0): number {
  const target = Math.max(part.reorderLevel * 2, perDay * COVER_DAYS);
  return Math.max(1, Math.ceil(Math.round((target - part.onHand) * 1000) / 1000));
}

/** The "to buy" list as a message to a seller: no prices and no stock figures, which are not the seller's business. */
export function buyListText(
  parts: readonly (BuyPart & { perDay?: number })[],
  words: { heading: string; closing: string; more: (count: number) => string },
): string {
  const lines = parts.slice(0, MAX_BUY_LINES).map((p, i) => {
    const name = p.name.replace(/\s+/g, " ").trim();
    return `${i + 1}. ${name}${p.sku ? ` (${p.sku})` : ""}: ${orderQty(p, p.perDay)} ${p.unit}`;
  });
  if (parts.length > MAX_BUY_LINES) lines.push(words.more(parts.length - MAX_BUY_LINES));
  return [words.heading, ...lines, words.closing].join("\n");
}

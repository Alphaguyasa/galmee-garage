/** Lines of an earlier visit, offered again on an open job of the same car. */
export type EarlierLines = {
  parts: readonly { id: string; itemId: string; name: string; qty: number }[];
  labour: readonly { id: string; description: string; amount: number }[];
};

export type RepeatLine =
  | { id: string; kind: "labour"; label: string; amount: number }
  | {
      id: string;
      kind: "part";
      label: string;
      qty: number;
      /** At today's price; the price of the earlier visit is not promised again. */
      amount: number;
      /** `short`: fewer in stock than last time. `gone`: no longer on the parts list. Neither can be added. */
      stock: "ok" | "short" | "gone";
      onHand: number;
    };

const key = (text: string) => text.trim().replace(/\s+/g, " ").toLocaleLowerCase();

/** What was done last time and is not on this job yet: the same part twice is one line with the quantities added up. */
export function repeatLines(
  earlier: EarlierLines,
  now: EarlierLines,
  parts: readonly { id: string; price: number; onHand: number }[],
): RepeatLine[] {
  const today = new Map(parts.map((p) => [p.id, p]));
  const partsNow = new Set(now.parts.map((p) => p.itemId));
  const labourNow = new Set(now.labour.map((l) => key(l.description)));
  const byItem = new Map<string, { id: string; name: string; qty: number }>();
  for (const p of earlier.parts) {
    if (partsNow.has(p.itemId)) continue;
    const seen = byItem.get(p.itemId);
    if (seen) seen.qty = Math.round((seen.qty + p.qty) * 1000) / 1000;
    else byItem.set(p.itemId, { id: p.itemId, name: p.name, qty: p.qty });
  }
  return [
    ...[...byItem.values()].map((p): RepeatLine => {
      const item = today.get(p.id);
      return {
        id: p.id, kind: "part", label: p.name, qty: p.qty,
        amount: item ? Math.round(item.price * p.qty * 100) / 100 : 0,
        stock: !item ? "gone" : item.onHand < p.qty ? "short" : "ok",
        onHand: item?.onHand ?? 0,
      };
    }),
    ...earlier.labour
      .filter((l) => !labourNow.has(key(l.description)))
      .map((l): RepeatLine => ({ id: l.id, kind: "labour", label: l.description, amount: l.amount })),
  ];
}

export const canRepeat = (line: RepeatLine) => line.kind === "labour" || line.stock === "ok";

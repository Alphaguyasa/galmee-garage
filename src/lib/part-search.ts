/** How many parts the list on the job card holds at once; typing narrows it down. */
export const PICK_ROWS = 50;

export type PickPart = { id: string; name: string; sku: string | null; onHand: number };

const plain = (text: string) => text.toLocaleLowerCase().replace(/\s+/g, " ").trim();

/** Parts whose name or code holds every word typed, in any order. Parts in stock come first, else the order given. */
export function searchParts<T extends PickPart>(parts: readonly T[], typed: string): T[] {
  const words = plain(typed).split(" ").filter(Boolean);
  const hits = words.length === 0 ? [...parts] : parts.filter((p) => {
    const text = plain(`${p.name} ${p.sku ?? ""}`);
    return words.every((w) => text.includes(w));
  });
  return [...hits.filter((p) => p.onHand > 0), ...hits.filter((p) => p.onHand <= 0)];
}

/**
 * The garage's usual labour lines ("Oil change", "Brake service" …) from what it has charged
 * before, most used first, each with the amount charged the last time. Offered as suggestions
 * when a labour line is added, so the counter types less and prices stay the same.
 */

export type CommonLabour = { description: string; amount: number; uses: number };

const key = (s: string) => s.replace(/\s+/g, " ").trim().toLocaleLowerCase();

/** `lines` newest first; at most `max` suggestions, each description used at least twice. */
export function commonLabour(lines: readonly { description: string; amount: number }[], max = 20): CommonLabour[] {
  const rows = new Map<string, CommonLabour>();
  for (const l of lines) {
    const description = l.description.replace(/\s+/g, " ").trim();
    if (!description || !(l.amount > 0)) continue;
    const k = key(description);
    const row = rows.get(k);
    if (row) row.uses += 1;
    else rows.set(k, { description, amount: l.amount, uses: 1 });
  }
  return [...rows.values()]
    .filter((r) => r.uses >= 2)
    .sort((a, b) => b.uses - a.uses || a.description.localeCompare(b.description))
    .slice(0, max);
}

/** The suggestion matching what was typed (any case or spacing), if any. */
export function matchLabour(typed: string, suggestions: readonly CommonLabour[]): CommonLabour | null {
  const k = key(typed);
  if (!k) return null;
  return suggestions.find((s) => key(s.description) === k) ?? null;
}

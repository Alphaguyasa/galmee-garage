type OwedJob = { balance: number; deliveredAt: string | null; openedAt: string; vehicle: { plate: string }; customer: { id: string; name: string; phone: string | null } };
export type OwedCustomer = { id: string; name: string; phone: string | null; amount: number; plates: string[]; since: string };

/** One line per customer with all their unpaid jobs together, whoever has owed the longest first. */
export function owedByCustomer(jobs: readonly OwedJob[]): OwedCustomer[] {
  const by = new Map<string, OwedCustomer>();
  for (const j of jobs) {
    if (j.balance <= 0) continue;
    const day = j.deliveredAt ?? j.openedAt;
    const c = by.get(j.customer.id) ?? { ...j.customer, amount: 0, plates: [], since: day };
    c.amount = (Math.round(c.amount * 100) + Math.round(j.balance * 100)) / 100;
    if (!c.plates.includes(j.vehicle.plate)) c.plates.push(j.vehicle.plate);
    if (day < c.since) c.since = day;
    by.set(c.id, c);
  }
  return [...by.values()].sort((a, b) => a.since.localeCompare(b.since) || a.name.localeCompare(b.name));
}

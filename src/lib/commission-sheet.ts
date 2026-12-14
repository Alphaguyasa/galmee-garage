/**
 * Mechanic pay sheet: every labour line booked in a period, grouped per mechanic, with the
 * mechanic's share of the labour at the rate the owner enters. Lines with no mechanic are kept
 * apart and earn no share. Same lines as the per-mechanic labour report (booked date, reversed
 * lines left out), so the two totals agree.
 */

export type LabourLine = {
  id: string;
  createdAt: string;
  description: string;
  amount: number;
  mechanicId: string | null;
  mechanicName: string | null;
  jobId: string;
  jobNo: number;
  plate: string;
};

export type MechanicSheet = {
  mechanicId: string | null;
  name: string | null;
  jobs: number;
  labour: number;
  /** Null when no rate was entered, or for lines with no mechanic. */
  pay: number | null;
  lines: LabourLine[];
};

const round2 = (n: number) => Math.round(n * 100) / 100;

/** Parses the rate field: a whole or decimal percent from 0 to 100, or null when empty or out of range. */
export function parseShare(value: string | undefined | null): number | null {
  const text = (value ?? "").trim().replace(",", ".");
  if (!/^\d{1,3}(\.\d{1,2})?$/.test(text)) return null;
  const n = Number(text);
  return n >= 0 && n <= 100 ? n : null;
}

export function buildCommissionSheet(lines: readonly LabourLine[], sharePct: number | null): MechanicSheet[] {
  const groups = new Map<string, MechanicSheet & { jobIds: Set<string> }>();
  for (const l of lines) {
    const key = l.mechanicId ?? "";
    let g = groups.get(key);
    if (!g) {
      g = { mechanicId: l.mechanicId, name: l.mechanicName, jobs: 0, labour: 0, pay: null, lines: [], jobIds: new Set() };
      groups.set(key, g);
    }
    g.lines.push(l);
    g.labour += l.amount;
    g.jobIds.add(l.jobId);
  }
  return [...groups.values()]
    .map(({ jobIds, ...g }) => ({
      ...g,
      jobs: jobIds.size,
      labour: round2(g.labour),
      pay: sharePct !== null && g.mechanicId !== null ? round2((g.labour * sharePct) / 100) : null,
      lines: [...g.lines].sort((a, b) => a.createdAt.localeCompare(b.createdAt)),
    }))
    .sort((a, b) => Number(a.mechanicId === null) - Number(b.mechanicId === null) || b.labour - a.labour);
}

/** UTC timestamps for Addis Ababa days `from`..`to` inclusive (ISO dates), for filtering timestamp columns. */
export function addisDayRange(from: string, to: string): { fromTs: string; toTs: string } {
  const start = new Date(`${from}T00:00:00+03:00`);
  const end = new Date(`${to}T00:00:00+03:00`);
  end.setUTCDate(end.getUTCDate() + 1);
  return { fromTs: start.toISOString(), toTs: end.toISOString() };
}

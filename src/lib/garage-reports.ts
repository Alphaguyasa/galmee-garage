/**
 * Garage's reports for the Galmee report screen: jobs closed (handed over) and money taken
 * on jobs, parts margin and best-selling parts. The kit fetches `from(view).select().gte().lt().order().limit()`; here each
 * "view" name is a small runner that does the real query (with plate, customer and mechanic
 * joined) and hands back flat rows. RLS does the tenant filtering, as everywhere else.
 */

import type { ReportClient, ReportDef, ReportRow } from "@/lib/galmee/report";
import { lineMargin, type MarginLevel } from "@/lib/part-margin";

export type Range = { from: string; to: string };
type RunnerResult = { data: ReportRow[] | null; error: { message: string } | null };
/** Runs one report query. `range` is null when the kit did not filter by date. */
export type SourceRunner = (range: Range | null, limit: number) => PromiseLike<RunnerResult>;

/** A ReportClient over named runners, so the kit's fetcher (cache, stale copy, row cap) is reused as is. */
export function runnerClient(runners: Record<string, SourceRunner>): ReportClient {
  return {
    from(view: string) {
      const run = runners[view];
      const range: Partial<Range> = {};
      const filter = {
        gte(_c: string, v: string) {
          range.from = v;
          return filter;
        },
        lt(_c: string, v: string) {
          range.to = v;
          return filter;
        },
        order() {
          return filter;
        },
        limit(n: number): PromiseLike<RunnerResult> {
          if (!run) return Promise.resolve({ data: null, error: { message: `unknown_report_source:${view}` } });
          const r = range.from && range.to ? { from: range.from, to: range.to } : null;
          return run(r, n);
        },
      };
      return { select: () => filter };
    },
    rpc(fn: string) {
      return { limit: () => Promise.resolve({ data: null, error: { message: `unknown_report_source:${fn}` } }) };
    },
  };
}

const num = (v: unknown) => {
  const n = typeof v === "number" ? v : Number(v);
  return Number.isFinite(n) ? n : 0;
};

type One<T> = T | T[] | null | undefined;
const first = <T,>(v: One<T>): T | undefined => (Array.isArray(v) ? v[0] : (v ?? undefined));

/** A handed-over job: its date is the hand-over, with plate, customer, mechanic and the money. */
export function closedJobRow(r: {
  id: string;
  job_no: unknown;
  delivered_at: string;
  parts_total: unknown;
  labour_total: unknown;
  total: unknown;
  balance: unknown;
  gr_vehicles?: One<{ plate?: string | null }>;
  customers?: One<{ name?: string | null }>;
  gr_mechanics?: One<{ name?: string | null }>;
}): ReportRow {
  return {
    id: r.id,
    created_at: r.delivered_at,
    job_no: num(r.job_no),
    plate: first(r.gr_vehicles)?.plate ?? "",
    customer: first(r.customers)?.name ?? "",
    mechanic: first(r.gr_mechanics)?.name ?? "",
    labour: num(r.labour_total),
    parts: num(r.parts_total),
    total: num(r.total),
    balance: num(r.balance),
  };
}

/** A payment taken on a job, with the job number and plate. */
export function jobPaymentRow(
  r: {
    id: string;
    created_at: string;
    amount: unknown;
    method: string;
    gr_job_cards?: One<{ job_no?: unknown; gr_vehicles?: One<{ plate?: string | null }> }>;
  },
  methodLabel: (method: string) => string = (m) => m,
): ReportRow {
  const job = first(r.gr_job_cards);
  return {
    id: r.id,
    created_at: r.created_at,
    job_no: job ? num(job.job_no) : "",
    plate: first(job?.gr_vehicles)?.plate ?? "",
    amount: num(r.amount),
    method: methodLabel(r.method),
  };
}

type PartNames = { name_en: string; name_am?: string | null; name_om?: string | null; cost?: unknown };

const partName = (item: PartNames | undefined, lang: string) =>
  !item ? "" : lang === "am" && item.name_am ? item.name_am : lang === "om" && item.name_om ? item.name_om : item.name_en;

/** Lines that need a look come first: below cost, then thin, then no cost recorded, then the rest. */
const LEVEL_ORDER: Record<MarginLevel, number> = { loss: 0, thin: 1, unknown: 2, ok: 3 };

/**
 * One part line put on a job, with its margin at what the part cost when it went on the job (its cost today for
 * lines from before that was kept). `flagged` is 1 for
 * a line sold below cost or on a thin margin, so the report can count them with a sum tile.
 */
export function partMarginRow(
  r: {
    id: string;
    created_at: string;
    qty: unknown;
    unit_price: unknown;
    line_total: unknown;
    unit_cost?: unknown;
    items?: One<PartNames>;
    gr_job_cards?: One<{ job_no?: unknown; gr_vehicles?: One<{ plate?: string | null }> }>;
  },
  lang: string,
  levelLabel: (level: MarginLevel) => string = (l) => l,
): ReportRow & { id: string; created_at: string; level: MarginLevel } {
  const item = first(r.items);
  const job = first(r.gr_job_cards);
  const qty = num(r.qty);
  const price = num(r.unit_price);
  const cost = num(r.unit_cost ?? item?.cost);
  const m = lineMargin(qty, price, cost);
  return {
    id: r.id,
    created_at: r.created_at,
    job_no: job ? num(job.job_no) : "",
    plate: first(job?.gr_vehicles)?.plate ?? "",
    part: partName(item, lang),
    qty,
    price,
    cost: m.level === "unknown" ? null : cost,
    sales: num(r.line_total),
    margin: m.level === "unknown" ? null : m.amount,
    check: m.share === null || m.level === "unknown" ? levelLabel(m.level) : `${levelLabel(m.level)} · ${Math.round(m.share * 100)}%`,
    flagged: m.level === "loss" || m.level === "thin" ? 1 : 0,
    level: m.level,
  };
}

/** Margin rows in review order: flagged lines first, oldest first within each group. */
export function sortForReview<T extends { level: MarginLevel; created_at: unknown }>(rows: T[]): T[] {
  return [...rows].sort(
    (a, b) => LEVEL_ORDER[a.level] - LEVEL_ORDER[b.level] || String(a.created_at).localeCompare(String(b.created_at)),
  );
}

const L = (en: string, am: string, om: string) => ({ en, am, om });
const JOB_NO = { key: "job_no", label: L("Job no.", "የሥራ ቁ.", "Lakk. hojii") } as const;
const PLATE = { key: "plate", label: L("Plate", "ሰሌዳ", "Taargaa") } as const;

/**
 * Best-selling parts: the period's part lines added up per part, biggest sales first, with how
 * many jobs used it and its share of all parts sold.
 */
export function topPartRows(
  lines: readonly {
    item_id?: string | null;
    qty: unknown;
    line_total: unknown;
    job_id?: string | null;
    items?: One<PartNames>;
  }[],
  lang: string,
): (ReportRow & { id: string })[] {
  const parts = new Map<string, { id: string; part: string; qty: number; sales: number; jobs: Set<string> }>();
  let total = 0;
  for (const l of lines) {
    const item = first(l.items);
    const id = l.item_id ?? partName(item, lang);
    if (!id) continue;
    const row = parts.get(id) ?? { id, part: partName(item, lang), qty: 0, sales: 0, jobs: new Set<string>() };
    row.qty += num(l.qty);
    row.sales += num(l.line_total);
    if (l.job_id) row.jobs.add(l.job_id);
    parts.set(id, row);
    total += num(l.line_total);
  }
  return [...parts.values()]
    .sort((a, b) => b.sales - a.sales || a.part.localeCompare(b.part))
    .map((r) => ({
      id: r.id,
      part: r.part,
      qty: Math.round(r.qty * 1000) / 1000,
      jobs: r.jobs.size,
      sales: Math.round(r.sales * 100) / 100,
      share: total > 0 ? `${Math.round((r.sales / total) * 100)}%` : "",
    }));
}

/**
 * Work done most: the period's labour lines added up per description (any case or spacing),
 * biggest labour first, with how many times, the average charged and the share of all labour.
 */
export function topWorkRows(lines: readonly { description: string | null; amount: unknown }[]): (ReportRow & { id: string })[] {
  const work = new Map<string, { id: string; work: string; times: number; labour: number }>();
  let total = 0;
  for (const l of lines) {
    const name = (l.description ?? "").replace(/\s+/g, " ").trim();
    if (!name) continue;
    const id = name.toLocaleLowerCase();
    const row = work.get(id) ?? { id, work: name, times: 0, labour: 0 };
    row.times += 1;
    row.labour += num(l.amount);
    work.set(id, row);
    total += num(l.amount);
  }
  return [...work.values()]
    .sort((a, b) => b.labour - a.labour || b.times - a.times || a.work.localeCompare(b.work))
    .map((r) => ({
      id: r.id,
      work: r.work,
      times: r.times,
      average: Math.round((r.labour / r.times) * 100) / 100,
      labour: Math.round(r.labour * 100) / 100,
      share: total > 0 ? `${Math.round((r.labour / total) * 100)}%` : "",
    }));
}

export const SOURCES = {
  closed: "gr:jobs_closed",
  payments: "gr:job_payments",
  margin: "gr:part_margin",
  top: "gr:top_parts",
  work: "gr:top_work",
} as const;

export const GARAGE_REPORTS: ReportDef[] = [
  {
    key: "closed",
    title: L("Jobs closed", "የተዘጉ ሥራዎች", "Hojii xumurame"),
    source: { view: SOURCES.closed },
    dateCol: "delivered_at",
    tiles: [
      { key: "count", label: L("Cars handed over", "የተረከቡ መኪኖች", "Konkolaataa kenname"), agg: "count" },
      { key: "total", label: L("Work done", "የተሠራ ሥራ", "Hojii hojjetame"), agg: "sum", col: "total", money: true },
      { key: "labour", label: L("Labour", "ጉልበት", "Humna"), agg: "sum", col: "labour", money: true },
      { key: "balance", label: L("Still to pay", "ቀሪ ክፍያ", "Kan hafe"), agg: "sum", col: "balance", money: true },
    ],
    columns: [
      { key: "created_at", label: L("Handed over", "የተረከበበት", "Kan kenname"), eth_date: true },
      JOB_NO,
      PLATE,
      { key: "customer", label: L("Customer", "ደንበኛ", "Maamila") },
      { key: "mechanic", label: L("Mechanic", "መካኒክ", "Mekaanikii") },
      { key: "labour", label: L("Labour", "ጉልበት", "Humna"), money: true },
      { key: "parts", label: L("Parts", "ዕቃዎች", "Meeshaa"), money: true },
      { key: "total", label: L("Total", "ጠቅላላ", "Waliigala"), money: true },
      { key: "balance", label: L("Still to pay", "ቀሪ ክፍያ", "Kan hafe"), money: true },
    ],
  },
  {
    key: "payments",
    title: L("Money taken on jobs", "በሥራ የተሰበሰበ ገንዘብ", "Maallaqa hojii irraa"),
    source: { view: SOURCES.payments },
    tiles: [
      { key: "amount", label: L("Collected", "የተሰበሰበ", "Kan walitti qabame"), agg: "sum", col: "amount", money: true },
      { key: "count", label: L("Payments", "ክፍያዎች", "Kaffaltii"), agg: "count" },
      { key: "avg", label: L("Average", "አማካይ", "Giddugaleessa"), agg: "avg", col: "amount", money: true },
    ],
    columns: [
      { key: "created_at", label: L("Date", "ቀን", "Guyyaa"), eth_date: true },
      JOB_NO,
      PLATE,
      { key: "amount", label: L("Amount", "መጠን", "Hanga"), money: true },
      { key: "method", label: L("Method", "መንገድ", "Mala") },
    ],
  },
  {
    key: "margin",
    title: L("Parts margin", "የዕቃ ትርፍ", "Bu'aa meeshaa"),
    source: { view: SOURCES.margin },
    tiles: [
      { key: "flagged", label: L("Lines to check", "መታየት ያለባቸው", "Kan ilaalamuu qabu"), agg: "sum", col: "flagged" },
      { key: "margin", label: L("Parts margin", "የዕቃ ትርፍ", "Bu'aa meeshaa"), agg: "sum", col: "margin", money: true },
      { key: "sales", label: L("Parts sold", "የተሸጡ ዕቃዎች", "Meeshaa gurgurame"), agg: "sum", col: "sales", money: true },
      { key: "count", label: L("Part lines", "የዕቃ መስመሮች", "Sarara meeshaa"), agg: "count" },
    ],
    columns: [
      { key: "check", label: L("Check · margin %", "ምልከታ · ትርፍ %", "Ilaalcha · bu'aa %") },
      JOB_NO,
      PLATE,
      { key: "part", label: L("Part", "ዕቃ", "Meeshaa") },
      { key: "qty", label: L("Qty", "ብዛት", "Baay'ina") },
      { key: "price", label: L("Price each", "የአንዱ ዋጋ", "Gatii tokkoo"), money: true },
      { key: "cost", label: L("Buying cost", "መግዣ", "Gatii bittaa"), money: true },
      { key: "margin", label: L("Margin", "ትርፍ", "Bu'aa"), money: true },
    ],
  },
  {
    key: "top",
    title: L("Best-selling parts", "በብዛት የተሸጡ ዕቃዎች", "Meeshaalee baay'ee gurguraman"),
    source: { view: SOURCES.top },
    tiles: [
      { key: "sales", label: L("Parts sold", "የተሸጡ ዕቃዎች", "Meeshaa gurgurame"), agg: "sum", col: "sales", money: true },
      { key: "count", label: L("Different parts", "የተለያዩ ዕቃዎች", "Meeshaalee adda addaa"), agg: "count" },
    ],
    columns: [
      { key: "part", label: L("Part", "ዕቃ", "Meeshaa") },
      { key: "qty", label: L("Qty", "ብዛት", "Baay'ina") },
      { key: "jobs", label: L("Jobs", "ሥራዎች", "Hojiiwwan") },
      { key: "sales", label: L("Sales", "ሽያጭ", "Gurgurtaa"), money: true },
      { key: "share", label: L("Share", "ድርሻ", "Qooda") },
    ],
  },
  {
    key: "work",
    title: L("Work done most", "በብዛት የተሠሩ ሥራዎች", "Hojiiwwan baay'ee hojjetaman"),
    source: { view: SOURCES.work },
    tiles: [
      { key: "labour", label: L("Labour", "ጉልበት", "Humna"), agg: "sum", col: "labour", money: true },
      { key: "times", label: L("Labour lines", "የሥራ መስመሮች", "Sarara hojii"), agg: "sum", col: "times" },
    ],
    columns: [
      { key: "work", label: L("Work", "ሥራ", "Hojii") },
      { key: "times", label: L("Times", "ጊዜ", "Si'a") },
      { key: "average", label: L("Average charged", "አማካይ ዋጋ", "Gatii giddugaleessaa"), money: true },
      { key: "labour", label: L("Labour", "ጉልበት", "Humna"), money: true },
      { key: "share", label: L("Share", "ድርሻ", "Qooda") },
    ],
  },
];

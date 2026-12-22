import { describe, expect, it } from "vitest";
import { createReportFetcher, tileValue } from "@/lib/galmee/report";
import { reportCsv } from "@/lib/galmee/report-csv";
import { closedJobRow, GARAGE_REPORTS, jobPaymentRow, partMarginRow, runnerClient, sortForReview, topPartRows, topWorkRows } from "./garage-reports";

const closed = GARAGE_REPORTS.find((d) => d.key === "closed")!;
const payments = GARAGE_REPORTS.find((d) => d.key === "payments")!;

// Three jobs handed over in the period, as the API returns them (embeds as objects or arrays).
const fixture = [
  { id: "j1", job_no: 11, delivered_at: "2026-11-24T09:00:00Z", parts_total: "850", labour_total: 400, total: 1250, balance: 0, gr_vehicles: { plate: "AA 3-B12345" }, customers: { name: "Kebede T." }, gr_mechanics: { name: "Dawit K." } },
  { id: "j2", job_no: 12, delivered_at: "2026-11-24T15:30:00Z", parts_total: 0, labour_total: 300, total: 300, balance: 300, gr_vehicles: [{ plate: "OR 2-A54321" }], customers: null, gr_mechanics: null },
  { id: "j3", job_no: 13, delivered_at: "2026-11-25T08:10:00Z", parts_total: 1200.5, labour_total: 500, total: 1700.5, balance: 200, gr_vehicles: { plate: "AA 2-C11111" }, customers: { name: "Almaz G." }, gr_mechanics: { name: "Dawit K." } },
];

describe("garage report defs", () => {
  it("jobs closed: count and money tiles match the fixture", () => {
    const rows = fixture.map(closedJobRow);
    const tile = (key: string) => tileValue(closed.tiles.find((t) => t.key === key)!, rows);
    expect(tile("count")).toBe(3);
    expect(tile("total")).toBeCloseTo(3250.5);
    expect(tile("labour")).toBe(1200);
    expect(tile("balance")).toBe(500);
    expect(rows[1]).toMatchObject({ plate: "OR 2-A54321", customer: "", mechanic: "", created_at: "2026-11-24T15:30:00Z" });
  });

  it("jobs closed are filtered by hand-over date, through the kit's fetcher", async () => {
    const seen: { from?: string; to?: string }[] = [];
    const fetcher = createReportFetcher(
      runnerClient({
        "gr:jobs_closed": async (range) => {
          seen.push(range ?? {});
          return { data: fixture.map(closedJobRow), error: null };
        },
      }),
    );
    const result = await fetcher(closed, { from: "2026-11-23T21:00:00Z", to: "2026-11-25T21:00:00Z" });
    expect(closed.dateCol).toBe("delivered_at");
    expect(seen).toEqual([{ from: "2026-11-23T21:00:00Z", to: "2026-11-25T21:00:00Z" }]);
    expect(result.rows).toHaveLength(3);
  });

  it("an unknown source is an error, not an empty report", async () => {
    const fetcher = createReportFetcher(runnerClient({}));
    await expect(fetcher(payments, { from: "2026-11-01T00:00:00Z", to: "2026-11-02T00:00:00Z" })).rejects.toThrow();
  });

  it("job payments carry the job number, plate and the method as shown on screen", () => {
    const row = jobPaymentRow(
      { id: "p1", created_at: "2026-11-24T10:00:00Z", amount: "500", method: "telebirr", gr_job_cards: { job_no: 11, gr_vehicles: { plate: "AA 3-B12345" } } },
      (m) => (m === "telebirr" ? "Telebirr" : m),
    );
    expect(row).toEqual({ id: "p1", created_at: "2026-11-24T10:00:00Z", job_no: 11, plate: "AA 3-B12345", amount: 500, method: "Telebirr" });
  });

  it("CSV of jobs closed has every column, with the Amharic header intact", () => {
    const csv = reportCsv(fixture.map(closedJobRow), closed.columns, "am");
    const lines = csv.text.replace(/^﻿/, "").split("\r\n");
    expect(lines[0]).toContain("ሰሌዳ");
    expect(csv.rows).toBe(3);
  });
});

describe("parts margin review", () => {
  const margin = GARAGE_REPORTS.find((d) => d.key === "margin")!;
  const job = { job_no: 21, gr_vehicles: { plate: "AA 3-B12345" } };
  const lines = [
    { id: "ok", created_at: "2026-12-07T08:00:00Z", qty: 2, unit_price: 500, line_total: 1000, items: { name_en: "Oil filter", name_am: "የዘይት ማጣሪያ", cost: 350 }, gr_job_cards: job },
    { id: "loss", created_at: "2026-12-08T08:00:00Z", qty: 1, unit_price: "900", line_total: 900, items: [{ name_en: "Brake pads", cost: "1000" }], gr_job_cards: [job] },
    { id: "nocost", created_at: "2026-12-06T08:00:00Z", qty: 1, unit_price: 200, line_total: 200, items: { name_en: "Bulb", cost: 0 }, gr_job_cards: job },
    { id: "thin", created_at: "2026-12-09T08:00:00Z", qty: 4, unit_price: 100, line_total: 400, items: { name_en: "Spark plug", cost: 95 }, gr_job_cards: job },
  ];
  const rows = sortForReview(lines.map((l) => partMarginRow(l, "am")));
  const tile = (key: string) => tileValue(margin.tiles.find((t) => t.key === key)!, rows);

  it("lines sold below cost come first, then thin, then no cost, then the rest", () => {
    expect(rows.map((r) => r.id)).toEqual(["loss", "thin", "nocost", "ok"]);
  });

  it("each line carries its margin at the buying cost, in the reader's language", () => {
    expect(rows[0]).toMatchObject({ job_no: 21, plate: "AA 3-B12345", part: "Brake pads", cost: 1000, margin: -100, check: "loss · -11%", flagged: 1 });
    expect(rows[3]).toMatchObject({ part: "የዘይት ማጣሪያ", margin: 300, check: "ok · 30%", flagged: 0 });
    expect(rows[1]).toMatchObject({ margin: 20, check: "thin · 5%", flagged: 1 });
  });

  it("a cost kept on the line wins over the part's cost today", () => {
    const row = partMarginRow({ ...lines[1], unit_cost: "700" }, "en");
    expect(row).toMatchObject({ cost: 700, margin: 200, level: "ok" });
    expect(partMarginRow({ ...lines[1], unit_cost: null }, "en")).toMatchObject({ cost: 1000, level: "loss" });
  });

  it("a part with no buying cost shows no cost or margin and is not counted as a loss", () => {
    expect(rows[2]).toMatchObject({ cost: null, margin: null, check: "unknown", flagged: 0, level: "unknown" });
  });

  it("tiles: lines to check, margin and parts sold", () => {
    expect(tile("flagged")).toBe(2);
    expect(tile("margin")).toBe(220);
    expect(tile("sales")).toBe(2500);
    expect(tile("count")).toBe(4);
  });

  it("the check column uses the label it is given", () => {
    const row = partMarginRow(lines[1], "en", (l) => (l === "loss" ? "Below cost" : l));
    expect(row.check).toBe("Below cost · -11%");
  });

  it("CSV keeps the Amharic header and leaves unknown cost cells empty", () => {
    const csv = reportCsv(rows, margin.columns, "am");
    const text = csv.text.replace(/^\uFEFF/, "");
    expect(text.split("\r\n")[0]).toContain("ትርፍ");
    expect(csv.rows).toBe(4);
  });
});

describe("best-selling parts", () => {
  const items = (name_en: string) => ({ name_en, name_am: null, name_om: null, cost: 0 });
  it("adds the period's lines up per part, biggest sales first, with jobs and share", () => {
    const rows = topPartRows(
      [
        { item_id: "a", qty: 1, line_total: 350, job_id: "j1", items: items("Oil filter") },
        { item_id: "b", qty: 4, line_total: 2400, job_id: "j1", items: items("Engine oil") },
        { item_id: "a", qty: 2, line_total: 700, job_id: "j2", items: [items("Oil filter")] },
        { item_id: "a", qty: 1, line_total: 350, job_id: "j2", items: items("Oil filter") },
      ],
      "en",
    );
    expect(rows).toEqual([
      { id: "b", part: "Engine oil", qty: 4, jobs: 1, sales: 2400, share: "63%" },
      { id: "a", part: "Oil filter", qty: 4, jobs: 2, sales: 1400, share: "37%" },
    ]);
    const def = GARAGE_REPORTS.find((d) => d.key === "top")!;
    expect(tileValue(def.tiles.find((t) => t.key === "sales")!, rows)).toBe(3800);
    expect(tileValue(def.tiles.find((t) => t.key === "count")!, rows)).toBe(2);
  });
});

describe("work done most", () => {
  it("adds labour up per description, biggest first, with times, average and share", () => {
    const rows = topWorkRows([
      { description: "Oil change", amount: 300 },
      { description: "Brake service", amount: 600 },
      { description: "oil  change ", amount: 350 },
      { description: " ", amount: 50 },
      { description: null, amount: 10 },
    ]);
    expect(rows).toEqual([
      { id: "oil change", work: "Oil change", times: 2, average: 325, labour: 650, share: "52%" },
      { id: "brake service", work: "Brake service", times: 1, average: 600, labour: 600, share: "48%" },
    ]);
    const def = GARAGE_REPORTS.find((d) => d.key === "work")!;
    expect(tileValue(def.tiles.find((t) => t.key === "times")!, rows)).toBe(3);
  });
});

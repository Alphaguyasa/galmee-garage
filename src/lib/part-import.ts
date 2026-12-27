import { plainNumber } from "@/lib/galmee/typed-number";

/** Most parts one import may add (a garage's price list rarely passes a few hundred lines). */
export const MAX_IMPORT_ROWS = 300;
/** Largest file accepted, in characters. */
export const MAX_IMPORT_CHARS = 150_000;

/** Same limits as the add-part form. */
const MAX_MONEY = 100_000_000;
const MAX_QTY = 1_000_000;

export type PartImportRow = {
  line: number;
  name: string;
  sku: string | null;
  unit: string | null;
  price: number;
  cost: number;
  reorder: number;
  openingQty: number | null;
};

export type PartImportProblem = "name" | "sku" | "unit" | "price" | "cost" | "reorder" | "qty" | "duplicateInFile" | "alreadyAPart";

type Columns = { name: number; sku: number; unit: number; price: number; cost: number; reorder: number; qty: number };

export type PartImportPlan = {
  rows: PartImportRow[];
  problems: { line: number; problem: PartImportProblem }[];
  /** True when the file had more rows than one import may add (the extra rows are not in `rows`). */
  tooMany: boolean;
  /** Which column each field came from, or -1 when missing. */
  columns: Columns;
};

/** A part already in the list, to skip lines that would add it a second time. */
export type KnownPart = { name: string; sku: string | null };

/** Splits CSV text into rows of cells (RFC 4180 quotes; comma, semicolon or tab, whichever the first line uses). */
export function parseCsv(text: string): string[][] {
  const body = text.replace(/^﻿/, "");
  const firstLine = body.split(/\r?\n/, 1)[0] ?? "";
  const counts = [",", ";", "\t"].map((d) => [d, firstLine.split(d).length - 1] as const);
  const delimiter = counts.reduce((best, c) => (c[1] > best[1] ? c : best), counts[0])[0];

  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  for (let i = 0; i < body.length; i++) {
    const ch = body[i];
    if (quoted) {
      if (ch === '"') {
        if (body[i + 1] === '"') {
          cell += '"';
          i++;
        } else quoted = false;
      } else cell += ch;
    } else if (ch === '"' && cell === "") quoted = true;
    else if (ch === delimiter) {
      row.push(cell);
      cell = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && body[i + 1] === "\n") i++;
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else cell += ch;
  }
  if (cell !== "" || row.length > 0) {
    row.push(cell);
    rows.push(row);
  }
  return rows.filter((r) => r.some((c) => c.trim() !== ""));
}

const HEADERS: Record<keyof Columns, readonly string[]> = {
  name: ["name", "part", "part name", "item", "description", "ስም", "ዕቃ", "እቃ", "የዕቃ ስም", "የእቃ ስም", "መለዋወጫ", "maqaa", "meeshaa", "maqaa meeshaa"],
  sku: ["code", "sku", "part no", "part number", "part no.", "ኮድ", "የዕቃ ኮድ", "koodii", "lakkoofsa meeshaa"],
  unit: ["unit", "uom", "መለኪያ", "safartuu"],
  price: ["price", "selling price", "sale price", "ዋጋ", "የመሸጫ ዋጋ", "መሸጫ", "gatii", "gatii gurgurtaa"],
  cost: ["cost", "buying price", "purchase price", "የገዙበት ዋጋ", "የግዢ ዋጋ", "መግዣ", "gatii bittaa"],
  reorder: ["reorder", "reorder at", "reorder level", "min", "minimum", "የሚታዘዝበት ወሰን", "ዝቅተኛ", "yeroo ajajuu", "xiqqaate"],
  qty: ["qty", "quantity", "stock", "in stock", "on hand", "opening stock", "ብዛት", "በመጋዘን", "መነሻ ብዛት", "baay'ina", "kuusaa", "kuusaa keessa"],
};

const headerKey = (h: string) => h.trim().toLowerCase().replace(/\s+/g, " ").replace(/[’`]/g, "'");

function findColumns(header: string[]): Columns | null {
  const norm = header.map(headerKey);
  const find = (names: readonly string[]) => norm.findIndex((h) => names.includes(h));
  const cols: Columns = {
    name: find(HEADERS.name), sku: find(HEADERS.sku), unit: find(HEADERS.unit), price: find(HEADERS.price),
    cost: find(HEADERS.cost), reorder: find(HEADERS.reorder), qty: find(HEADERS.qty),
  };
  return cols.name >= 0 && cols.price >= 0 ? cols : null;
}

/** Without a header the columns are read in the add-part form's order. */
const DEFAULT_COLUMNS: Columns = { name: 0, sku: 1, unit: 2, price: 3, cost: 4, reorder: 5, qty: 6 };

/**
 * A number as spreadsheets write it: "1,250.50", "1 250", "850 ብር", "Br 90". Empty gives `empty`;
 * anything else that is not a plain non-negative number gives null.
 */
export function parseAmount(raw: string, empty: number | null): number | null {
  const v = plainNumber(raw.trim().replace(/^(birr|br\.?|etb|ብር)\s*/i, "").replace(/\s*(birr|br\.?|etb|ብር)$/i, ""));
  if (v === "") return empty;
  if (!/^\d+(\.\d+)?$/.test(v)) return null;
  return Number(v);
}

const clean = (v: string) => v.trim().replace(/\s+/g, " ");
const nameKey = (name: string) => clean(name).toLocaleLowerCase();
const skuKey = (sku: string) => sku.trim().toLocaleUpperCase();

/**
 * Reads a parts list exported from Excel or Google Sheets as CSV. A header row naming the columns
 * (English, Amharic or Afaan Oromo) is used when it has at least a name and a price column;
 * otherwise the columns are name, code, unit, price, cost, reorder at, stock. Every row is checked
 * the way the add-part form checks it. A part already in the list (same code, or same name) or
 * twice in the file is skipped, so running the same file again adds nothing.
 */
export function planPartImport(text: string, known: readonly KnownPart[]): PartImportPlan {
  const all = parseCsv(text.slice(0, MAX_IMPORT_CHARS));
  const header = all.length > 0 ? findColumns(all[0]) : null;
  const columns = header ?? DEFAULT_COLUMNS;
  const firstData = header ? 1 : 0;

  const knownSkus = new Set(known.flatMap((p) => (p.sku ? [skuKey(p.sku)] : [])));
  const knownNames = new Set(known.map((p) => nameKey(p.name)));
  const fileSkus = new Set<string>();
  const fileNames = new Set<string>();
  const rows: PartImportRow[] = [];
  const problems: PartImportPlan["problems"] = [];
  let tooMany = false;

  for (let i = firstData; i < all.length; i++) {
    const cells = all[i];
    const line = i + 1;
    const get = (col: number) => (col >= 0 ? (cells[col] ?? "") : "");
    const bad = (problem: PartImportProblem) => problems.push({ line, problem });

    const name = clean(get(columns.name));
    if (name.length < 2 || name.length > 120) {
      bad("name");
      continue;
    }
    const skuRaw = clean(get(columns.sku));
    if (skuRaw.length > 40) {
      bad("sku");
      continue;
    }
    const sku = skuRaw === "" ? null : skuRaw;
    const unitRaw = clean(get(columns.unit));
    if (unitRaw.length > 12) {
      bad("unit");
      continue;
    }
    const price = parseAmount(get(columns.price), null);
    if (price === null || price > MAX_MONEY) {
      bad("price");
      continue;
    }
    const cost = parseAmount(get(columns.cost), 0);
    if (cost === null || cost > MAX_MONEY) {
      bad("cost");
      continue;
    }
    const reorder = parseAmount(get(columns.reorder), 0);
    if (reorder === null || reorder > MAX_QTY) {
      bad("reorder");
      continue;
    }
    const qty = parseAmount(get(columns.qty), 0);
    if (qty === null || qty > MAX_QTY) {
      bad("qty");
      continue;
    }
    if (knownNames.has(nameKey(name)) || (sku && knownSkus.has(skuKey(sku)))) {
      bad("alreadyAPart");
      continue;
    }
    if (fileNames.has(nameKey(name)) || (sku && fileSkus.has(skuKey(sku)))) {
      bad("duplicateInFile");
      continue;
    }
    if (rows.length >= MAX_IMPORT_ROWS) {
      tooMany = true;
      break;
    }
    fileNames.add(nameKey(name));
    if (sku) fileSkus.add(skuKey(sku));
    rows.push({ line, name, sku, unit: unitRaw === "" ? null : unitRaw, price, cost, reorder, openingQty: qty > 0 ? qty : null });
  }
  return { rows, problems, tooMany, columns };
}

/** Column names of the sample file, in the reader's language (each is one the importer recognises). */
const TEMPLATE_HEADERS: Record<"am" | "om" | "en", readonly string[]> = {
  am: ["ስም", "ኮድ", "መለኪያ", "ዋጋ", "የገዙበት ዋጋ", "የሚታዘዝበት ወሰን", "ብዛት"],
  om: ["maqaa", "koodii", "safartuu", "gatii", "gatii bittaa", "yeroo ajajuu", "baay'ina"],
  en: ["name", "code", "unit", "price", "cost", "reorder at", "stock"],
};

/**
 * A small sample file to fill in: the header row and one example part. Starts with a byte-order
 * mark so Excel opens Amharic text correctly.
 */
export function partImportTemplate(locale: "am" | "om" | "en", unit: string): string {
  const example = ["Oil filter", "OF-1", unit, "350", "280", "5", "12"];
  const line = (cells: readonly string[]) => cells.map((c) => (/[",;\n]/.test(c) ? `"${c.replace(/"/g, '""')}"` : c)).join(",");
  return `﻿${line(TEMPLATE_HEADERS[locale])}\r\n${line(example)}\r\n`;
}

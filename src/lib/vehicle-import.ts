import { MAX_IMPORT_CHARS, parseCsv } from "@/lib/part-import";
import { plateKey } from "@/lib/plate";

/** Most cars one import may add; a bigger list goes in a second file. */
export const MAX_CAR_ROWS = 300;

export type VehicleImportRow = {
  line: number;
  plate: string;
  owner: string;
  phone: string | null;
  make: string | null;
  model: string | null;
  year: number | null;
  color: string | null;
};

export type VehicleImportProblem = "plate" | "owner" | "phone" | "make" | "model" | "year" | "color" | "duplicateInFile" | "alreadyACar";

type Columns = Record<"plate" | "owner" | "phone" | "make" | "model" | "year" | "color", number>;

export type VehicleImportPlan = {
  rows: VehicleImportRow[];
  problems: { line: number; problem: VehicleImportProblem }[];
  /** True when the file had more cars than one import may add (the extra ones are not in `rows`). */
  tooMany: boolean;
  columns: Columns;
};

const HEADERS: Record<keyof Columns, readonly string[]> = {
  plate: ["plate", "plate number", "plate no", "plate no.", "number plate", "ሰሌዳ", "የሰሌዳ ቁጥር", "ታርጋ", "gabatee", "lakkoofsa gabatee", "taargaa"],
  owner: ["owner", "owner name", "customer", "customer name", "name", "ባለቤት", "የባለቤት ስም", "ደንበኛ", "የደንበኛ ስም", "ስም", "abbaa qabeenyaa", "maamila", "maqaa maamilaa", "maqaa"],
  phone: ["phone", "phone number", "mobile", "tel", "telephone", "ስልክ", "ስልክ ቁጥር", "የስልክ ቁጥር", "bilbila", "lakkoofsa bilbilaa"],
  make: ["make", "brand", "maker", "አምራች", "ብራንድ", "oomishaa", "biraandii"],
  model: ["model", "car", "car model", "ሞዴል", "የመኪና ሞዴል", "moodeela"],
  year: ["year", "model year", "ዓመት", "ዓ.ም.", "የተሠራበት ዓመት", "waggaa", "bara"],
  color: ["color", "colour", "ቀለም", "halluu"],
};

const DEFAULT_COLUMNS: Columns = { plate: 0, owner: 1, phone: 2, make: 3, model: 4, year: 5, color: 6 };

const clean = (v: string) => v.trim().replace(/\s+/g, " ");

function findColumns(header: string[]): Columns | null {
  const norm = header.map((h) => clean(h).toLowerCase());
  const cols = Object.fromEntries(Object.entries(HEADERS).map(([k, names]) => [k, norm.findIndex((h) => names.includes(h))])) as Columns;
  return cols.plate >= 0 && cols.owner >= 0 ? cols : null;
}

/**
 * A phone as spreadsheets keep it. Excel drops the first 0 of a number ("911234567") and the plus
 * ("251911234567"); both are put back. Empty gives "", anything that is not an Ethiopian number gives null.
 */
export function importPhone(raw: string): string | null {
  const v = raw.trim().replace(/^'/, "").replace(/[\s().-]/g, "");
  if (v === "") return "";
  const fixed = /^[1-9]\d{8}$/.test(v) ? `0${v}` : /^251[1-9]\d{8}$/.test(v) ? `+${v}` : v;
  return /^(\+251|0)[1-9]\d{8}$/.test(fixed) ? fixed : null;
}

/**
 * Reads a list of cars and their owners saved as CSV. A header row (English, Amharic or Afaan Oromo) is used
 * when it names at least the plate and the owner; otherwise the columns are plate, owner, phone, make, model,
 * year, color. Rows are checked by the database's own rules. A plate the garage already has, or that is twice in
 * the file, is skipped, so running the same file again adds nothing.
 */
export function planVehicleImport(text: string, knownPlates: readonly string[], thisYear: number): VehicleImportPlan {
  const all = parseCsv(text.slice(0, MAX_IMPORT_CHARS));
  const header = all.length > 0 ? findColumns(all[0]) : null;
  const columns = header ?? DEFAULT_COLUMNS;
  const known = new Set(knownPlates.map(plateKey));
  const inFile = new Set<string>();
  const rows: VehicleImportRow[] = [];
  const problems: VehicleImportPlan["problems"] = [];
  let tooMany = false;

  for (let i = header ? 1 : 0; i < all.length; i++) {
    const line = i + 1;
    const get = (col: number) => clean(col >= 0 ? (all[i][col] ?? "") : "");
    const plate = get(columns.plate).toUpperCase();
    const key = plateKey(plate);
    const owner = get(columns.owner);
    const phone = importPhone(get(columns.phone));
    const make = get(columns.make);
    const model = get(columns.model);
    const yearText = get(columns.year);
    const year = yearText === "" ? null : Number(yearText);
    const color = get(columns.color);

    const problem: VehicleImportProblem | null =
      key.length < 2 || plate.length > 20 ? "plate"
      : owner.length < 2 || owner.length > 120 ? "owner"
      : phone === null ? "phone"
      : make.length > 60 ? "make"
      : model.length > 60 ? "model"
      : year !== null && (!/^\d{4}$/.test(yearText) || year < 1950 || year > thisYear + 1) ? "year"
      : color.length > 40 ? "color"
      : known.has(key) ? "alreadyACar"
      : inFile.has(key) ? "duplicateInFile"
      : null;
    if (problem) {
      problems.push({ line, problem });
      continue;
    }
    if (rows.length >= MAX_CAR_ROWS) {
      tooMany = true;
      break;
    }
    inFile.add(key);
    rows.push({ line, plate, owner, phone: phone || null, make: make || null, model: model || null, year, color: color || null });
  }
  return { rows, problems, tooMany, columns };
}

/**
 * Groups cars that must be added one after the other: cars with the same phone belong to one owner, and the
 * second car only finds the owner once the first one is saved. Cars without a phone each stand alone.
 */
export function byOwner(rows: readonly VehicleImportRow[]): VehicleImportRow[][] {
  const groups = new Map<string, VehicleImportRow[]>();
  for (const r of rows) {
    const key = r.phone ?? `line ${r.line}`;
    groups.set(key, [...(groups.get(key) ?? []), r]);
  }
  return [...groups.values()];
}

const TEMPLATE_HEADERS: Record<"am" | "om" | "en", readonly string[]> = {
  am: ["ሰሌዳ", "ባለቤት", "ስልክ", "አምራች", "ሞዴል", "ዓመት", "ቀለም"],
  om: ["gabatee", "maamila", "bilbila", "oomishaa", "moodeela", "waggaa", "halluu"],
  en: ["plate", "owner", "phone", "make", "model", "year", "color"],
};

/** A small sample file to fill in; the byte-order mark makes Excel open Amharic text correctly. */
export function vehicleImportTemplate(locale: "am" | "om" | "en"): string {
  return `\uFEFF${TEMPLATE_HEADERS[locale].join(",")}\r\n3-AA 12345,Abebe Kebede,0911 000 000,Toyota,Corolla,2012,White\r\n`;
}

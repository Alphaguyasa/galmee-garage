import "server-only";
import { garageErrorKey, isWriteHold } from "@/lib/garage-errors";
import { sortSuppliers, type SupplierBalance, type SupplierEntry } from "@/lib/supplier-book";
import { createClient } from "@/lib/supabase/server";
import type { Result } from "./garage";
import { getSession } from "./session";

/**
 * What the garage owes the shops it buys parts from (`gr_suppliers`, `gr_supplier_entries`, `gr_supplier_balances`). Owner and
 * managers only. Newer than the generated types; a database without it says the table is unknown, and then no screen offers it.
 */
type Failure = { message: string; code?: string } | null;
type Answer<T> = { data: T[] | null; error: Failure };
type Filter<T> = {
  eq(column: string, value: string): Filter<T>;
  order(column: string, o?: { ascending: boolean }): Filter<T>;
  range(from: number, to: number): PromiseLike<Answer<T>>;
  select(columns: string): PromiseLike<Answer<T>>;
};
type BalanceRow = { supplier_id: string; name: string; phone: string | null; active: boolean; balance: number; next_due: string | null; oldest_open_day: string | null };
type EntryRow = { id: string; kind: "bill" | "payment"; amount: number; day: string; due_date: string | null; method: string | null; note: string | null; created_at: string; void_reason: string | null };
type ShopRow = { id: string; note: string | null };
type Method = "cash" | "telebirr" | "cbe_birr" | "bank" | "other";
type Db = {
  from(table: "gr_supplier_balances"): { select(columns: string): Filter<BalanceRow> };
  from(table: "gr_supplier_entries"): { select(columns: string): Filter<EntryRow> };
  from(table: "gr_suppliers"): { select(columns: string): Filter<ShopRow>; insert(row: ShopInput): { select(columns: string): PromiseLike<Answer<ShopRow>> }; update(row: Partial<ShopInput & { active: boolean }>): Filter<ShopRow> };
  rpc(fn: "gr_supplier_entry", args: { p_supplier: string; p_kind: string; p_amount: number; p_client_ref: string; p_day: string; p_due: string | null; p_method: Method | null; p_note: string | null }): PromiseLike<{ error: Failure }>;
  rpc(fn: "gr_supplier_void", args: { p_entry: string; p_reason: string }): PromiseLike<{ error: Failure }>;
};
const db = async () => (await createClient()) as unknown as Db;
const BALANCE = "supplier_id, name, phone, active, balance, next_due, oldest_open_day";
/** The data API answers with at most this many rows; a garage has a few dozen shops. */
const MOST = 1000;

function rows<T>({ data, error }: Answer<T>): T[] | null {
  if (error?.code === "PGRST205" || error?.code === "42P01") return null;
  if (error) throw new Error("load shops");
  return data ?? [];
}
const toBalance = (r: BalanceRow): SupplierBalance => ({ id: r.supplier_id, name: r.name, phone: r.phone, active: r.active, balance: Number(r.balance), nextDue: r.next_due, openSince: r.oldest_open_day });

async function mayUse(): Promise<boolean> {
  return (await getSession()).profile.role !== "staff";
}

/** Every shop with what is owed, whom to pay first on top; null for staff and for a database without them. */
export async function listShops(): Promise<SupplierBalance[] | null> {
  if (!(await mayUse())) return null;
  const found = rows(await (await db()).from("gr_supplier_balances").select(BALANCE).order("supplier_id").range(0, MOST - 1));
  return found && sortSuppliers(found.map(toBalance));
}

export type Shop = SupplierBalance & { note: string | null; entries: SupplierEntry[] };

export async function getShop(id: string): Promise<Shop | null> {
  if (!(await mayUse())) return null;
  const client = await db();
  const [balance, shop] = await Promise.all([
    client.from("gr_supplier_balances").select(BALANCE).eq("supplier_id", id).range(0, 0),
    client.from("gr_suppliers").select("id, note").eq("id", id).range(0, 0),
  ]);
  const [b, s] = [rows(balance)?.[0], rows(shop)?.[0]];
  if (!b || !s) return null;
  const entries: EntryRow[] = [];
  // Page by page: the balance after each line is only right with the whole book.
  for (let from = 0; from < 20 * MOST; from += MOST) {
    const page = rows(await client.from("gr_supplier_entries").select("id, kind, amount, day, due_date, method, note, created_at, void_reason").eq("supplier_id", id).order("day").order("created_at").order("id").range(from, from + MOST - 1)) ?? [];
    entries.push(...page);
    if (page.length < MOST) break;
  }
  return {
    ...toBalance(b), note: s.note,
    entries: entries.map((e) => ({ id: e.id, kind: e.kind, amount: Number(e.amount), day: e.day, createdAt: e.created_at, dueDay: e.due_date, method: e.method, note: e.note, voidReason: e.void_reason })),
  };
}

type ShopInput = { name: string; phone: string | null; note: string | null };
const refused = (error: Failure): Result<never> => ({ ok: false, error: error?.code === "23505" ? "shop_exists" : error?.code === "42501" && !isWriteHold(error?.message) ? "not_allowed" : garageErrorKey(error?.message) });

export async function addShop(input: ShopInput): Promise<Result> {
  const { error } = await (await db()).from("gr_suppliers").insert(input).select("id");
  return error ? refused(error) : { ok: true, data: undefined };
}

export async function editShop(id: string, input: ShopInput & { active: boolean }): Promise<Result> {
  const { data, error } = await (await db()).from("gr_suppliers").update(input).eq("id", id).select("id");
  if (error) return refused(error);
  return data?.length === 1 ? { ok: true, data: undefined } : { ok: false, error: "not_allowed" };
}

export async function recordShopEntry(e: { shop: string; kind: "bill" | "payment"; amount: number; clientRef: string; day: string; due: string | null; method: Method | null; note: string | null }): Promise<Result> {
  const { error } = await (await db()).rpc("gr_supplier_entry", {
    p_supplier: e.shop, p_kind: e.kind, p_amount: e.amount, p_client_ref: e.clientRef, p_day: e.day, p_due: e.kind === "bill" ? e.due : null, p_method: e.kind === "payment" ? e.method : null, p_note: e.note,
  });
  return error ? refused(error) : { ok: true, data: undefined };
}

export async function strikeOutShopEntry(entry: string, reason: string): Promise<Result> {
  const { error } = await (await db()).rpc("gr_supplier_void", { p_entry: entry, p_reason: reason });
  return error ? refused(error) : { ok: true, data: undefined };
}

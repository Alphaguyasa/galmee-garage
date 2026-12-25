import "server-only";
import { garageErrorKey, isWriteHold } from "@/lib/garage-errors";
import { planCount, type Batch, type CountReason } from "@/lib/stock-count";
import { readByIds } from "@/lib/read-pages";
import { createClient } from "@/lib/supabase/server";
import { itemName, type PartDTO, type Result } from "@/server/dal/garage";

export type PartDetail = PartDTO & { active: boolean };

export async function getPart(id: string, locale: string): Promise<PartDetail | null> {
  const supabase = await createClient();
  const [item, stock] = await Promise.all([
    supabase.from("items").select("id, sku, name_en, name_am, name_om, unit, price, cost, reorder_level, active").eq("id", id).maybeSingle(),
    supabase.from("item_stock").select("qty_on_hand").eq("item_id", id).maybeSingle(),
  ]);
  if (item.error) throw item.error;
  if (stock.error) throw stock.error;
  const i = item.data;
  if (!i) return null;
  return {
    id: i.id, name: itemName(i, locale), sku: i.sku, unit: i.unit, price: i.price, cost: i.cost,
    reorderLevel: i.reorder_level, onHand: stock.data?.qty_on_hand ?? 0, active: i.active,
  };
}

export type MovementDTO = {
  id: string;
  /** What it did to the stock: below zero when parts left. */
  change: number;
  reason: string | null;
  at: string;
  byName: string | null;
  job: { id: string; jobNo: number; plate: string } | null;
};

const SHOWN = 50;

/** The last movements of a part, newest first: deliveries, jobs, counts. `more` when older ones were left out. */
export async function listMovements(item: string): Promise<{ rows: MovementDTO[]; more: boolean }> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("stock_movements")
    .select("id, type, qty, reason, ref_table, ref_id, user_id, created_at")
    .eq("item_id", item)
    .order("created_at", { ascending: false })
    .order("id")
    .limit(SHOWN + 1);
  if (error) throw error;
  const rows = data.slice(0, SHOWN);
  const lines = [...new Set(rows.flatMap((m) => (m.ref_table === "gr_job_parts" && m.ref_id ? [m.ref_id] : [])))];
  // Names and jobs only explain a movement; without them the list still stands.
  const [people, jobs] = await Promise.all([
    supabase.from("profiles").select("user_id, full_name"),
    lines.length === 0
      ? []
      : readByIds(lines, (ids, from, to) => supabase.from("gr_job_parts").select("id, gr_job_cards(id, job_no, gr_vehicles(plate))").in("id", ids).order("id").range(from, to)).catch(() => []),
  ]);
  // read-ok: only the names beside the figures; a line without one stays right.
  const names = new Map((people.data ?? []).map((p) => [p.user_id, p.full_name]));
  const byLine = new Map(jobs.map((l) => [l.id, l.gr_job_cards]));
  return {
    more: data.length > SHOWN,
    rows: rows.map((m) => {
      const job = m.ref_id ? byLine.get(m.ref_id) : null;
      return {
        id: m.id,
        change: m.type === "out" ? -m.qty : m.qty,
        reason: m.reason,
        at: m.created_at,
        byName: m.user_id ? (names.get(m.user_id) ?? null) : null,
        job: job ? { id: job.id, jobNo: job.job_no, plate: job.gr_vehicles?.plate ?? "" } : null,
      };
    }),
  };
}

const refused = (error: { message: string; code?: string }): Result<never> => ({
  ok: false,
  error: error.code === "42501" && !isWriteHold(error.message) ? "not_allowed" : error.code === "23505" ? "sku_taken" : garageErrorKey(error.message),
});
const done: Result = { ok: true, data: undefined };

/**
 * New details of a part. A new price counts from the next job on: lines already on a job keep theirs.
 * The name the person reads is the one that changes; the names in the other languages stay.
 */
export async function updatePart(
  input: { item: string; name: string; sku?: string; unit: string; price: number; cost: number; reorder: number },
  locale: string,
): Promise<Result> {
  const supabase = await createClient();
  const { data: now, error: failed } = await supabase.from("items").select("name_en, name_am, name_om").eq("id", input.item).maybeSingle();
  if (failed) return refused(failed);
  if (!now) return { ok: false, error: "item_not_found" };
  const name = locale === "am" && now.name_am ? { name_am: input.name } : locale === "om" && now.name_om ? { name_om: input.name } : { name_en: input.name };
  const { data, error } = await supabase
    .from("items")
    .update({ ...name, sku: input.sku ?? null, unit: input.unit, price: input.price, cost: input.cost, reorder_level: input.reorder })
    .eq("id", input.item)
    .select("id")
    .maybeSingle();
  if (error) return refused(error);
  return data ? done : { ok: false, error: "not_allowed" };
}

/** A part no longer kept leaves the lists; its lines on old jobs and its movements stay. */
export async function setPartActive(item: string, active: boolean): Promise<Result> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("items").update({ active }).eq("id", item).select("id").maybeSingle();
  if (error) return refused(error);
  return data ? done : { ok: false, error: "not_allowed" };
}

/** Sets the stock to what was counted. `expected` is the stock the person saw; if it moved since, nothing changes. */
export async function countStock(input: { item: string; expected: number; counted: number; reason: CountReason }): Promise<Result> {
  const supabase = await createClient();
  const [batches, item] = await Promise.all([
    // Deliveries without an expiry date come last, as when parts are taken for a job.
    supabase.from("stock_batches").select("id, qty").eq("item_id", input.item).order("expiry_date", { nullsFirst: false }).order("received_at").limit(1000),
    supabase.from("items").select("cost").eq("id", input.item).maybeSingle(),
  ]);
  if (batches.error) return refused(batches.error);
  if (item.error) return refused(item.error);
  if (!item.data) return { ok: false, error: "item_not_found" };
  const list: Batch[] = batches.data;
  const now = list.reduce((sum, b) => sum + b.qty, 0);
  if (Math.abs(now - input.expected) > 0.0005) return { ok: false, error: "stock_moved" };
  const plan = planCount(list, input.counted);
  for (const s of plan.set) {
    const { error } = await supabase.rpc("adjust_stock", { p_batch: s.batch, p_new_qty: s.qty, p_reason: input.reason });
    if (error) return refused(error);
  }
  if (plan.receive > 0) {
    const { error } = await supabase.rpc("receive_stock", { p_item: input.item, p_qty: plan.receive, p_cost: item.data.cost });
    if (error) return refused(error);
  }
  return done;
}

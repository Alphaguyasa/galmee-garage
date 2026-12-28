import "server-only";
import { phoneSearch } from "@/lib/phone";
import { readByIds, readPages } from "@/lib/read-pages";
import { createClient } from "@/lib/supabase/server";
import { garageErrorKey } from "@/lib/garage-errors";
import { plateKey } from "@/lib/plate";
import { sameName } from "@/lib/same-name";
import type { LabourLine } from "@/lib/commission-sheet";
import { COMEBACK_DAYS, type ComebackJob } from "@/lib/comebacks";
import { commonLabour, type CommonLabour } from "@/lib/common-labour";
import { addisToday } from "@/lib/report-range";
import { LEAD_DAYS, forecastStockOut, type StockForecast } from "@/lib/stock-forecast";
import type { KnownPart, PartImportRow } from "@/lib/part-import";
import { byOwner, type VehicleImportRow } from "@/lib/vehicle-import";
import type { JobStatus } from "@/server/validation";
import type { Database, Enums } from "@/lib/database.types";
import { getSession } from "@/server/dal/session";

export type Result<T = void> = { ok: true; data: T } | { ok: false; error: string };

type Names = { name_en: string; name_am: string | null; name_om: string | null };
export type VehicleRef = { id: string; plate: string; make: string | null; model: string | null; notes?: string | null };

const JOB_COLUMNS =
  "id, job_no, status, complaint, work_done, odometer_km, parts_total, labour_total, total, paid_total, balance, opened_at, ready_at, delivered_at, mechanic_id, gr_vehicles(id, plate, make, model, notes), customers(id, name, phone), gr_mechanics(id, name)" as const;

export type JobDTO = {
  id: string;
  jobNo: number;
  status: JobStatus;
  complaint: string;
  workDone: string | null;
  odometerKm: number | null;
  partsTotal: number;
  labourTotal: number;
  /** What was let off the bill: the lines come to more than the total by this much. */
  discount: number;
  total: number;
  paidTotal: number;
  balance: number;
  openedAt: string;
  readyAt: string | null;
  deliveredAt: string | null;
  mechanicId: string | null;
  mechanicName: string | null;
  vehicle: VehicleRef;
  customer: { id: string; name: string; phone: string | null };
};

type JobRow = {
  id: string; job_no: number; status: string; complaint: string; work_done: string | null; odometer_km: number | null;
  parts_total: number; labour_total: number; total: number; paid_total: number; balance: number;
  opened_at: string; ready_at: string | null; delivered_at: string | null; mechanic_id: string | null;
  gr_vehicles: VehicleRef; customers: { id: string; name: string; phone: string | null }; gr_mechanics: { id: string; name: string } | null;
};

function toJob(r: JobRow): JobDTO {
  return {
    id: r.id, jobNo: r.job_no, status: r.status as JobStatus, complaint: r.complaint, workDone: r.work_done,
    odometerKm: r.odometer_km, partsTotal: r.parts_total, labourTotal: r.labour_total, discount: Math.max(0, Math.round((r.parts_total + r.labour_total - r.total) * 100) / 100), total: r.total,
    paidTotal: r.paid_total, balance: r.balance, openedAt: r.opened_at, readyAt: r.ready_at, deliveredAt: r.delivered_at,
    mechanicId: r.mechanic_id, mechanicName: r.gr_mechanics?.name ?? null,
    vehicle: r.gr_vehicles, customer: r.customers,
  };
}

const OPEN_STATUSES = ["open", "in_progress", "waiting_parts", "ready"];

function failure(message: string | undefined): Result<never> {
  return { ok: false, error: garageErrorKey(message) };
}

export function itemName(item: Names, locale: string): string {
  if (locale === "am" && item.name_am) return item.name_am;
  if (locale === "om" && item.name_om) return item.name_om;
  return item.name_en;
}

// ---- reads (RLS scopes every query to the caller's tenant) ----

export type VehicleHit = VehicleRef & { ownerName: string | null; ownerPhone: string | null };

export async function searchVehicles(query: string): Promise<VehicleHit[]> {
  const key = plateKey(query);
  if (key.length < 2) return [];
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("gr_vehicles")
    .select("id, plate, make, model, customers(name, phone)")
    .ilike("plate_key", `%${key}%`)
    .order("plate")
    .limit(20);
  if (error) throw error;
  return data.map((v) => ({
    id: v.id, plate: v.plate, make: v.make, model: v.model,
    ownerName: v.customers?.name ?? null, ownerPhone: v.customers?.phone ?? null,
  }));
}

/** The job with this number in the caller's garage, if any (counter staff often have the paper number). */
export async function getJobByNo(jobNo: number): Promise<JobDTO | null> {
  if (!Number.isSafeInteger(jobNo) || jobNo < 1) return null;
  const supabase = await createClient();
  const { data, error } = await supabase.from("gr_job_cards").select(JOB_COLUMNS).eq("job_no", jobNo).maybeSingle();
  if (error) throw error;
  return data ? toJob(data as unknown as JobRow) : null;
}

export async function listOpenJobs(mechanicId?: string): Promise<JobDTO[]> {
  const supabase = await createClient();
  const { rows } = await readPages((from, to) => {
    const q = supabase.from("gr_job_cards").select(JOB_COLUMNS).in("status", OPEN_STATUSES);
    return (mechanicId ? q.eq("mechanic_id", mechanicId) : q).order("opened_at").order("id").range(from, to);
  }, 5000);
  return (rows as unknown as JobRow[]).map(toJob);
}

/** Every job with money still owed on it: the totals by age are added up from these. */
export async function listUnpaidJobs(): Promise<JobDTO[]> {
  const supabase = await createClient();
  const { rows } = await readPages(
    (from, to) => supabase.from("gr_job_cards").select(JOB_COLUMNS).gt("balance", 0).neq("status", "cancelled").order("opened_at").order("id").range(from, to),
    20_000,
  );
  return (rows as unknown as JobRow[]).map(toJob);
}

/**
 * The pay date agreed when each job was handed over on credit (the debt row's due date), keyed
 * by job id. Jobs handed over without a date are not in the map.
 */
export async function listJobPayDates(jobIds: readonly string[]): Promise<Map<string, string>> {
  const out = new Map<string, string>();
  if (jobIds.length === 0) return out;
  const supabase = await createClient();
  for (let i = 0; i < jobIds.length; i += 150) {
    const { data, error } = await supabase
      .from("credit_ledger")
      .select("ref_id, due_date")
      .eq("ref_table", "gr_job_cards")
      .eq("type", "debt")
      .not("due_date", "is", null)
      .in("ref_id", jobIds.slice(i, i + 150));
    if (error) throw error;
    for (const r of data) if (r.ref_id && r.due_date) out.set(r.ref_id, r.due_date);
  }
  return out;
}

export async function getJob(id: string): Promise<JobDTO | null> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("gr_job_cards").select(JOB_COLUMNS).eq("id", id).maybeSingle();
  if (error) throw error;
  return data ? toJob(data as unknown as JobRow) : null;
}

export type JobLines = {
  parts: { id: string; itemId: string; name: string; qty: number; unitPrice: number; lineTotal: number; /** What the part cost when it went on the job; the cost today when none was kept, 0 when neither is known. Owner and manager screens only. */ unitCost: number; costKept: boolean }[];
  labour: { id: string; description: string; amount: number; mechanicName: string | null }[];
  payments: { id: string; amount: number; method: Enums<"pay_method">; createdAt: string }[];
};

export async function getJobLines(jobId: string, locale: string): Promise<JobLines> {
  return (await listJobLines([jobId], locale)).get(jobId) ?? { parts: [], labour: [], payments: [] };
}

/** The lines of many jobs, read together: a car with fifty visits takes the same three requests as one with two. */
export async function listJobLines(jobIds: readonly string[], locale: string): Promise<Map<string, JobLines>> {
  const lines = new Map<string, JobLines>(jobIds.map((id) => [id, { parts: [], labour: [], payments: [] }]));
  if (jobIds.length === 0) return lines;
  const supabase = await createClient();
  const [parts, labour, payments] = await Promise.all([
    readByIds(jobIds, (ids, from, to) =>
      supabase.from("gr_job_parts").select("id, job_id, item_id, qty, unit_price, line_total, unit_cost, items(name_en, name_am, name_om, cost)").in("job_id", ids).is("reversed_at", null).order("created_at").order("id").range(from, to),
    ),
    readByIds(jobIds, (ids, from, to) =>
      supabase.from("gr_job_labour").select("id, job_id, description, amount, gr_mechanics(name)").in("job_id", ids).is("reversed_at", null).order("created_at").order("id").range(from, to),
    ),
    readByIds(jobIds, (ids, from, to) =>
      supabase.from("gr_job_payments").select("id, job_id, amount, method, created_at").in("job_id", ids).order("created_at").order("id").range(from, to),
    ),
  ]);
  for (const p of parts)
    lines.get(p.job_id)?.parts.push({
      id: p.id, itemId: p.item_id, name: p.items ? itemName(p.items, locale) : "", qty: p.qty, unitPrice: p.unit_price, lineTotal: Number(p.line_total),
      unitCost: Number(p.unit_cost ?? p.items?.cost ?? 0), costKept: p.unit_cost != null,
    });
  for (const l of labour) lines.get(l.job_id)?.labour.push({ id: l.id, description: l.description, amount: l.amount, mechanicName: l.gr_mechanics?.name ?? null });
  for (const p of payments) lines.get(p.job_id)?.payments.push({ id: p.id, amount: p.amount, method: p.method, createdAt: p.created_at });
  return lines;
}

/** The car's last handed-over visit before this one that has parts or labour on it. */
export async function lastVisitLines(vehicleId: string, beforeIso: string, locale: string): Promise<{ id: string; jobNo: number; openedAt: string; lines: JobLines } | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("gr_job_cards")
    .select("id, job_no, opened_at")
    .eq("vehicle_id", vehicleId)
    .eq("status", "delivered")
    .lt("opened_at", beforeIso)
    .order("opened_at", { ascending: false })
    .limit(5);
  if (error) throw error;
  const lines = await listJobLines(data.map((j) => j.id), locale);
  for (const j of data) {
    const l = lines.get(j.id);
    if (l && l.parts.length + l.labour.length > 0) return { id: j.id, jobNo: j.job_no, openedAt: j.opened_at, lines: l };
  }
  return null;
}

export type LikeJob = { id: string; jobNo: number; plate: string; complaint: string };

/** The newest hand-overs of other cars of the same make and model, to take parts and work from. */
export async function listLikeJobs(vehicle: VehicleRef): Promise<LikeJob[]> {
  if (!vehicle.make || !vehicle.model) return [];
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("gr_job_cards")
    .select("id, job_no, complaint, gr_vehicles!inner(plate, make, model)")
    .eq("status", "delivered")
    .neq("vehicle_id", vehicle.id)
    .eq("gr_vehicles.make", vehicle.make)
    .eq("gr_vehicles.model", vehicle.model)
    .gt("total", 0)
    .order("delivered_at", { ascending: false })
    .limit(4);
  if (error) throw error;
  return data.map((j) => ({ id: j.id, jobNo: j.job_no, plate: j.gr_vehicles.plate, complaint: j.complaint }));
}

/** Owner or manager: what this part really cost, e.g. one bought outside for this job. The database checks role and job again. */
export async function setPartCost(part: string, cost: number): Promise<Result> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("gr_set_part_cost", { p_part: part, p_cost: cost });
  return error ? { ok: false, error: garageErrorKey(error.message) } : { ok: true, data: undefined };
}

export type VehicleHistory = {
  vehicle: VehicleRef & { color: string | null; notes: string | null; customerId: string | null; year: number | null; ownerName: string | null; ownerPhone: string | null };
  jobs: (JobDTO & { lines: JobLines })[];
};

/** Everything ever done to a vehicle, newest first. Reversed lines are left out. */
export async function getVehicleHistory(id: string, locale: string): Promise<VehicleHistory | null> {
  const supabase = await createClient();
  const [vehicle, jobs] = await Promise.all([
    supabase.from("gr_vehicles").select("id, plate, make, model, color, year, notes, customer_id, customers(name, phone)").eq("id", id).maybeSingle(),
    supabase.from("gr_job_cards").select(JOB_COLUMNS).eq("vehicle_id", id).neq("status", "cancelled").order("opened_at", { ascending: false }).limit(100),
  ]);
  if (vehicle.error) throw vehicle.error;
  if (jobs.error) throw jobs.error;
  if (!vehicle.data) return null;
  const list = (jobs.data as unknown as JobRow[]).map(toJob);
  const lines = await listJobLines(list.map((j) => j.id), locale);
  return {
    vehicle: {
      id: vehicle.data.id, plate: vehicle.data.plate, make: vehicle.data.make, model: vehicle.data.model,
      color: vehicle.data.color, notes: vehicle.data.notes, customerId: vehicle.data.customer_id, year: vehicle.data.year,
      ownerName: vehicle.data.customers?.name ?? null, ownerPhone: vehicle.data.customers?.phone ?? null,
    },
    jobs: list.map((j) => ({ ...j, lines: lines.get(j.id) ?? { parts: [], labour: [], payments: [] } })),
  };
}

export type MechanicDTO = { id: string; name: string; phone: string | null; active: boolean };

export async function listMechanics(activeOnly = true): Promise<MechanicDTO[]> {
  const supabase = await createClient();
  let q = supabase.from("gr_mechanics").select("id, name, phone, active").order("name");
  if (activeOnly) q = q.eq("active", true);
  const { data, error } = await q;
  if (error) throw error;
  return data;
}

export type PartDTO = { id: string; name: string; sku: string | null; unit: string; price: number; cost: number; reorderLevel: number; onHand: number };

/**
 * Parts that will run out within LEAD_DAYS at the pace they go onto jobs (last 90 days, reversed
 * lines left out), keyed by item id. Thin or missing history gives no forecast; a failed read gives none.
 */
export async function partStockForecasts(parts: readonly { id: string; onHand: number }[]): Promise<Record<string, StockForecast>> {
  const withStock = parts.filter((p) => p.onHand > 0);
  if (withStock.length === 0) return {};
  const today = addisToday();
  const since = new Date(Date.parse(`${today}T00:00:00+03:00`) - 91 * 86_400_000).toISOString();
  const supabase = await createClient();
  const read = await readPages(
    (from, to) => supabase.from("gr_job_parts").select("item_id, qty, created_at").is("reversed_at", null).gte("created_at", since).order("id").range(from, to),
    100_000,
  ).catch(() => null);
  if (!read) return {};
  const sold = new Map<string, Map<string, number>>();
  for (const m of read.rows) {
    const q = Number(m.qty);
    if (!(q > 0) || !m.item_id) continue;
    const day = addisToday(Date.parse(m.created_at));
    const perItem = sold.get(m.item_id) ?? new Map<string, number>();
    perItem.set(day, (perItem.get(day) ?? 0) + q);
    sold.set(m.item_id, perItem);
  }
  const out: Record<string, StockForecast> = {};
  for (const p of withStock) {
    const s = sold.get(p.id);
    if (!s) continue;
    const f = forecastStockOut({ sold: s, onHand: p.onHand, today });
    if (f && f.days < LEAD_DAYS) out[p.id] = f;
  }
  return out;
}

/** More parts than any garage keeps; the reads stop here. */
const MAX_PARTS = 10_000;

/** Every part on the price list with what is in stock, by name; or, with `active` false, the ones no longer used. */
export async function listParts(locale: string, search?: string, active = true): Promise<PartDTO[]> {
  const supabase = await createClient();
  const term = search?.replace(/[%,()]/g, " ").trim();
  const [items, stock] = await Promise.all([
    readPages((from, to) => {
      let q = supabase.from("items").select("id, sku, name_en, name_am, name_om, unit, price, cost, reorder_level").eq("active", active);
      if (term) q = q.or(`name_en.ilike.%${term}%,name_am.ilike.%${term}%,name_om.ilike.%${term}%,sku.ilike.%${term}%`);
      return q.order("name_en").order("id").range(from, to);
    }, MAX_PARTS),
    // Stock of switched-off parts is in this view too, so it can be the longer list.
    readPages((from, to) => supabase.from("item_stock").select("item_id, qty_on_hand").order("item_id").range(from, to), 5 * MAX_PARTS),
  ]);
  const onHand = new Map(stock.rows.map((s) => [s.item_id, s.qty_on_hand ?? 0]));
  return items.rows.map((i) => ({
    id: i.id, name: itemName(i, locale), sku: i.sku, unit: i.unit, price: i.price, cost: i.cost,
    reorderLevel: i.reorder_level, onHand: onHand.get(i.id) ?? 0,
  }));
}

// ---- writes ----

function requireManager(role: string): boolean {
  return role === "owner" || role === "manager";
}

export type OtherOwner = { ok: false; error: "phone_of_other"; who: string };

/** Whose phone this is already, when it is written for another name: the car would go to that person, with its bills. */
export async function phoneOfOther(supabase: Awaited<ReturnType<typeof createClient>>, phone: string, name: string): Promise<OtherOwner | null> {
  // read-ok: the check only asks once more; without it the database decides as before.
  const { data } = await supabase.from("customers").select("name").eq("phone", phone).order("created_at").limit(1);
  return data?.[0] && !sameName(data[0].name, name) ? { ok: false, error: "phone_of_other", who: data[0].name } : null;
}

export async function openJob(input: {
  plate: string; complaint: string; customerName?: string; customerPhone?: string;
  make?: string; model?: string; mechanic?: string; odometer?: number; clientRef: string;
}): Promise<Result<string> | OtherOwner> {
  const supabase = await createClient();
  if (input.customerPhone && input.customerName) {
    // A new car goes to whoever has this phone. For a car the garage knows, the owner is known and the name is not read.
    const [car, owner] = await Promise.all([
      supabase.from("gr_vehicles").select("id").eq("plate_key", plateKey(input.plate)).limit(1),
      phoneOfOther(supabase, input.customerPhone, input.customerName),
    ]);
    if (car.error) return failure(car.error.message);
    if (car.data.length === 0 && owner) return owner;
  }
  const { data, error } = await supabase.rpc("gr_open_job", {
    p_plate: input.plate, p_complaint: input.complaint, p_customer_name: input.customerName, p_customer_phone: input.customerPhone,
    p_make: input.make, p_model: input.model, p_mechanic: input.mechanic, p_odometer: input.odometer, p_client_ref: input.clientRef,
  });
  return error ? failure(error.message) : { ok: true, data };
}

export async function addPart(input: { job: string; item: string; qty: number; unitPrice?: number; clientRef: string }): Promise<Result> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("gr_add_part", { p_job: input.job, p_item: input.item, p_qty: input.qty, p_unit_price: input.unitPrice, p_client_ref: input.clientRef });
  return error ? failure(error.message) : { ok: true, data: undefined };
}

export async function reversePart(id: string): Promise<Result> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("gr_reverse_part", { p_part: id });
  return error ? failure(error.message) : { ok: true, data: undefined };
}

/** Answers with the new line's id; the same `clientRef` twice gives the same line. */
export async function addLabour(input: { job: string; description: string; amount: number; mechanic?: string; clientRef: string }): Promise<Result<string>> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("gr_add_labour", { p_job: input.job, p_description: input.description, p_amount: input.amount, p_mechanic: input.mechanic, p_client_ref: input.clientRef });
  return error ? failure(error.message) : { ok: true, data };
}

export async function reverseLabour(id: string): Promise<Result> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("gr_reverse_labour", { p_labour: id });
  return error ? failure(error.message) : { ok: true, data: undefined };
}

export async function updateJob(input: { job: string; mechanic?: string; workDone?: string; odometer?: number }): Promise<Result> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("gr_update_job", { p_job: input.job, p_mechanic: input.mechanic, p_work_done: input.workDone, p_odometer: input.odometer });
  if (!error) return { ok: true, data: undefined };
  // The list offers only the garage's own people, so the one it does not take is one who left.
  const key = garageErrorKey(error.message);
  return { ok: false, error: key === "mechanic_not_found" ? "mechanic_left" : key };
}

export async function setJobStatus(input: { job: string; status: JobStatus; due?: string }): Promise<Result> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("gr_set_status", { p_job: input.job, p_status: input.status, p_due: input.due });
  return error ? failure(error.message) : { ok: true, data: undefined };
}

export async function addMechanic(input: { name: string; phone?: string }): Promise<Result> {
  const { profile } = await getSession();
  if (!requireManager(profile.role)) return { ok: false, error: "not_allowed" };
  const supabase = await createClient();
  const { error } = await supabase.from("gr_mechanics").insert({ name: input.name, phone: input.phone });
  if (error) return { ok: false, error: error.code === "23505" ? "mechanic_exists" : garageErrorKey(error.message) };
  return { ok: true, data: undefined };
}

/** A name or a phone typed wrong. */
export async function updateMechanic(input: { mechanic: string; name: string; phone?: string }): Promise<Result> {
  const { profile } = await getSession();
  if (!requireManager(profile.role)) return { ok: false, error: "not_allowed" };
  const supabase = await createClient();
  const { data, error } = await supabase.from("gr_mechanics").update({ name: input.name, phone: input.phone ?? null }).eq("id", input.mechanic).select("id");
  if (error) return { ok: false, error: error.code === "23505" ? "mechanic_exists" : garageErrorKey(error.message) };
  return data.length === 1 ? { ok: true, data: undefined } : { ok: false, error: "not_allowed" };
}

export async function setMechanicActive(input: { mechanic: string; active: boolean }): Promise<Result> {
  const { profile } = await getSession();
  if (!requireManager(profile.role)) return { ok: false, error: "not_allowed" };
  const supabase = await createClient();
  const { error } = await supabase.from("gr_mechanics").update({ active: input.active }).eq("id", input.mechanic);
  return error ? failure(error.message) : { ok: true, data: undefined };
}

export async function addPartItem(input: { name: string; sku?: string; unit: string; price: number; cost: number; reorder: number; openingQty?: number }): Promise<Result> {
  const { profile } = await getSession();
  if (!requireManager(profile.role)) return { ok: false, error: "not_allowed" };
  const supabase = await createClient();
  // Sent again after a lost answer it would be there twice. The same name with another code is another part.
  const same = await supabase.from("items").select("name_en, sku").ilike("name_en", input.name.trim().replace(/[\\%_]/g, "\\$&").replace(/\s+/g, "%")).limit(50);
  if (same.error) return failure(same.error.message);
  if (same.data.some((p) => sameName(p.name_en, input.name) && (p.sku ?? "") === (input.sku ?? ""))) return { ok: false, error: "part_exists" };
  const { data, error } = await supabase
    .from("items")
    .insert({ name_en: input.name, sku: input.sku, unit: input.unit, price: input.price, cost: input.cost, reorder_level: input.reorder })
    .select("id")
    .single();
  if (error) return { ok: false, error: error.code === "23505" ? "sku_taken" : garageErrorKey(error.message) };
  if (input.openingQty) {
    const { error: stockError } = await supabase.rpc("receive_stock", { p_item: data.id, p_qty: input.openingQty, p_cost: input.cost });
    // The part is there; "try again" would only add it a second time.
    if (stockError) return { ok: false, error: "part_without_stock" };
  }
  return { ok: true, data: undefined };
}

/** Every plate the garage has, so an import skips the cars already there. */
export async function listKnownPlates(): Promise<string[]> {
  const supabase = await createClient();
  const { rows } = await readPages((from, to) => supabase.from("gr_vehicles").select("plate").order("id").range(from, to), 50_000);
  return rows.map((v) => v.plate);
}

/**
 * Adds imported cars and their owners through `gr_import_vehicle`, a few owners at a time; one owner's cars go one
 * after the other so they share one customer. A plate added by someone else in the meantime counts as `existing`.
 */
export async function importVehicles(rows: VehicleImportRow[]): Promise<{ added: number; existing: number; failed: number }> {
  const supabase = await createClient();
  const count = { added: 0, existing: 0, failed: 0 };
  const groups = byOwner(rows);
  const worker = async () => {
    for (let group = groups.shift(); group; group = groups.shift()) {
      for (const r of group) {
        const { data, error } = await supabase.rpc("gr_import_vehicle", {
          p_plate: r.plate,
          p_customer_name: r.owner,
          p_customer_phone: r.phone ?? undefined,
          p_make: r.make ?? undefined,
          p_model: r.model ?? undefined,
          p_year: r.year ?? undefined,
          p_color: r.color ?? undefined,
        });
        if (error) count.failed++;
        else if (data === "exists") count.existing++;
        else count.added++;
      }
    }
  };
  await Promise.all(Array.from({ length: 6 }, worker));
  return count;
}

/** Every part the garage has (active or not), by each of its names and its code, so an import skips them. */
export async function listKnownParts(): Promise<KnownPart[]> {
  const supabase = await createClient();
  const { rows: data } = await readPages((from, to) => supabase.from("items").select("sku, name_en, name_am, name_om").order("id").range(from, to), 50_000);
  return data.flatMap((i) =>
    [i.name_en, i.name_am, i.name_om].filter((n): n is string => !!n).map((name, k) => ({ name, sku: k === 0 ? i.sku : null })),
  );
}

/**
 * Adds imported parts the way the add-part form does (row, then opening stock through `receive_stock`),
 * five at a time. A part whose stock could not be received still counts as added, and is reported apart.
 */
export async function importParts(rows: PartImportRow[], defaultUnit: string): Promise<{ added: number; failed: number; stockFailed: number }> {
  const { profile } = await getSession();
  if (!requireManager(profile.role)) return { added: 0, failed: rows.length, stockFailed: 0 };
  const supabase = await createClient();
  let added = 0;
  let failed = 0;
  let stockFailed = 0;
  for (let i = 0; i < rows.length; i += 5) {
    const results = await Promise.all(
      rows.slice(i, i + 5).map(async (r) => {
        const { data, error } = await supabase
          .from("items")
          .insert({ name_en: r.name, sku: r.sku, unit: r.unit ?? defaultUnit, price: r.price, cost: r.cost, reorder_level: r.reorder })
          .select("id")
          .single();
        if (error) return "failed" as const;
        if (r.openingQty) {
          const { error: stockError } = await supabase.rpc("receive_stock", { p_item: data.id, p_qty: r.openingQty, p_cost: r.cost });
          if (stockError) return "stockFailed" as const;
        }
        return "added" as const;
      }),
    );
    for (const r of results) {
      if (r === "failed") failed++;
      else {
        added++;
        if (r === "stockFailed") stockFailed++;
      }
    }
  }
  return { added, failed, stockFailed };
}

/** Sent again under the same `clientRef` after a lost answer, the delivery is still counted once. */
export async function receiveStock(input: { item: string; qty: number; cost: number; clientRef: string }): Promise<Result> {
  const { profile } = await getSession();
  if (!requireManager(profile.role)) return { ok: false, error: "not_allowed" };
  const supabase = await createClient();
  const { error } = await supabase.rpc("receive_stock_once", { p_item: input.item, p_qty: input.qty, p_cost: input.cost, p_client_ref: input.clientRef });
  return error ? failure(error.message) : { ok: true, data: undefined };
}

/** Back to the scripted demo state; the database refuses anyone but the owner of the demo garage. */
export async function resetDemo(): Promise<Result> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("gr_demo_reset");
  return error ? failure(error.message) : { ok: true, data: undefined };
}

/** Only the empty demo tenant can load the seed; the database checks owner and name. */
export async function loadDemoData(): Promise<Result<number>> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("gr_load_demo_data");
  if (error) return failure(error.message);
  return { ok: true, data };
}

export type CustomerRow = { id: string; name: string; phone: string | null; balance: number };

const CUSTOMERS_SHOWN = 100;

/** Customers by name, the first hundred unless `all`; with `owingOnly` every one who owes, the biggest balance first. */
export async function listCustomers(search?: string, { owingOnly = false, all = false } = {}): Promise<{ customers: CustomerRow[]; more: boolean }> {
  const supabase = await createClient();
  const term = search?.replace(/[%,()]/g, " ").trim();
  const { rows, capped } = await readPages((from, to) => {
    let q = supabase.from("customer_balances").select("customer_id, name, phone, balance");
    if (term) q = q.or(`name.ilike.%${term}%,phone.ilike.%${phoneSearch(term) ?? term}%`);
    if (owingOnly) q = q.gt("balance", 0).order("balance", { ascending: false });
    return q.order("name").order("customer_id").range(from, to);
  }, owingOnly || all ? 20_000 : CUSTOMERS_SHOWN);
  return { customers: rows.flatMap((c) => (c.customer_id ? [{ id: c.customer_id, name: c.name ?? "", phone: c.phone, balance: c.balance ?? 0 }] : [])), more: capped };
}

/** Totals and hand-over dates of the customer's finished jobs, for their history line. */
export async function listCustomerHandedOver(customerId: string): Promise<{ total: number; deliveredAt: string | null }[]> {
  const supabase = await createClient();
  const { rows: data } = await readPages(
    (from, to) =>
      supabase
        .from("gr_job_cards")
        .select("total, delivered_at")
        .eq("customer_id", customerId)
        .eq("status", "delivered")
        .order("id")
        .range(from, to),
    20_000,
  );
  return data.map((j) => ({ total: Number(j.total), deliveredAt: j.delivered_at }));
}

export type CustomerDetail = {
  customer: CustomerRow;
  vehicles: VehicleRef[];
  unpaidJobs: JobDTO[];
  ledger: { id: string; type: string; amount: number; dueDate: string | null; createdAt: string }[];
};

export async function getCustomerDetail(id: string): Promise<CustomerDetail | null> {
  const supabase = await createClient();
  const [customer, balance, vehicles, jobs, ledger] = await Promise.all([
    supabase.from("customers").select("id, name, phone").eq("id", id).maybeSingle(),
    supabase.from("customer_balances").select("balance").eq("customer_id", id).maybeSingle(),
    supabase.from("gr_vehicles").select("id, plate, make, model").eq("customer_id", id).order("plate"),
    supabase.from("gr_job_cards").select(JOB_COLUMNS).eq("customer_id", id).gt("balance", 0).neq("status", "cancelled").order("opened_at"),
    readPages((from, to) => supabase.from("credit_ledger").select("id, type, amount, due_date, created_at").eq("customer_id", id).order("created_at", { ascending: false }).order("id").range(from, to), 20_000),
  ]);
  for (const r of [customer, balance, vehicles, jobs]) if (r.error) throw r.error;
  if (!customer.data) return null;
  return {
    customer: { id: customer.data.id, name: customer.data.name, phone: customer.data.phone, balance: balance.data?.balance ?? 0 },
    vehicles: vehicles.data ?? [],
    unpaidJobs: ((jobs.data ?? []) as unknown as JobRow[]).map(toJob),
    ledger: ledger.rows.map((l) => ({ id: l.id, type: l.type, amount: l.amount, dueDate: l.due_date, createdAt: l.created_at })),
  };
}

export type ReportDayDTO = { day: string; jobsDelivered: number; parts: number; labour: number; collected: number };

/** Per Addis Ababa day: jobs handed over, their parts and labour value, and money collected. */
export async function dailyReport(from: string, to: string): Promise<ReportDayDTO[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("gr_daily_report", { p_from: from, p_to: to });
  if (error) throw new Error("report_unavailable");
  return (data ?? []).map((d) => ({
    day: d.day,
    jobsDelivered: d.jobs_delivered,
    parts: Number(d.parts),
    labour: Number(d.labour),
    collected: Number(d.collected),
  }));
}

/** Labour lines booked in the range (UTC timestamps), with mechanic, job number and plate; for the mechanic pay sheet. */
export async function listLabourLines(fromTs: string, toTs: string): Promise<LabourLine[]> {
  const supabase = await createClient();
  const { rows: data } = await readPages(
    (from, to) =>
      supabase
        .from("gr_job_labour")
        .select("id, created_at, description, amount, mechanic_id, job_id, gr_mechanics(name), gr_job_cards(job_no, gr_vehicles(plate))")
        .is("reversed_at", null)
        .gte("created_at", fromTs)
        .lt("created_at", toTs)
        .order("created_at")
        .order("id")
        .range(from, to),
    50_000,
  );
  return data.map((l) => ({
    id: l.id,
    createdAt: l.created_at,
    description: l.description,
    amount: Number(l.amount),
    mechanicId: l.mechanic_id,
    mechanicName: l.gr_mechanics?.name ?? null,
    jobId: l.job_id,
    jobNo: l.gr_job_cards?.job_no ?? 0,
    plate: l.gr_job_cards?.gr_vehicles?.plate ?? "",
  }));
}

export type ComebackJobDTO = ComebackJob & { jobNo: number; plate: string; complaint: string; workDone: string | null };

const COMEBACK_COLUMNS = "id, job_no, vehicle_id, status, complaint, work_done, opened_at, delivered_at, mechanic_id, gr_mechanics(name), gr_vehicles(plate)" as const;

type ComebackRow = {
  id: string; job_no: number; vehicle_id: string; status: string; complaint: string; work_done: string | null;
  opened_at: string; delivered_at: string | null; mechanic_id: string | null;
  gr_mechanics: { name: string } | null; gr_vehicles: { plate: string } | null;
};

function toComebackJob(r: ComebackRow): ComebackJobDTO {
  return {
    id: r.id, jobNo: r.job_no, vehicleId: r.vehicle_id, status: r.status, complaint: r.complaint, workDone: r.work_done,
    openedAt: r.opened_at, deliveredAt: r.delivered_at, mechanicId: r.mechanic_id, mechanicName: r.gr_mechanics?.name ?? null,
    plate: r.gr_vehicles?.plate ?? "",
  };
}

/** The car's last hand-over before `beforeIso` (at most one row), for the comeback note on the job card. */
export async function lastHandOver(vehicleId: string, beforeIso: string): Promise<ComebackJobDTO[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("gr_job_cards")
    .select(COMEBACK_COLUMNS)
    .eq("vehicle_id", vehicleId)
    .eq("status", "delivered")
    .lte("delivered_at", beforeIso)
    .order("delivered_at", { ascending: false })
    .limit(1);
  if (error) throw error;
  return (data as unknown as ComebackRow[]).map(toComebackJob);
}

/** The car's newest odometer reading on a job opened before `beforeIso` (cancelled jobs left out). */
export async function previousReading(vehicleId: string, beforeIso: string): Promise<{ id: string; jobNo: number; km: number } | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("gr_job_cards")
    .select("id, job_no, odometer_km")
    .eq("vehicle_id", vehicleId)
    .neq("status", "cancelled")
    .not("odometer_km", "is", null)
    .lt("opened_at", beforeIso)
    .order("opened_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) throw error;
  return data && data.odometer_km != null ? { id: data.id, jobNo: data.job_no, km: data.odometer_km } : null;
}

/**
 * Jobs needed for the comeback report of [fromTs, toTs): opened before the end and opened or
 * handed over in the period or the COMEBACK_DAYS before it. Cancelled jobs are left out.
 */
export async function listJobsForComebacks(fromTs: string, toTs: string): Promise<ComebackJobDTO[]> {
  const since = new Date(Date.parse(fromTs) - COMEBACK_DAYS * 86_400_000).toISOString();
  const supabase = await createClient();
  const { rows: data } = await readPages(
    (from, to) =>
      supabase
        .from("gr_job_cards")
        .select(COMEBACK_COLUMNS)
        .neq("status", "cancelled")
        .lt("opened_at", toTs)
        .or(`opened_at.gte.${since},delivered_at.gte.${since}`)
        .order("opened_at")
        .order("id")
        .range(from, to),
    50_000,
  );
  return (data as unknown as ComebackRow[]).map(toComebackJob);
}

/** The garage's usual labour lines with the amount charged last time (from the newest 1,000 lines). */
export async function listCommonLabour(): Promise<CommonLabour[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("gr_job_labour")
    .select("description, amount")
    .is("reversed_at", null)
    .order("created_at", { ascending: false })
    .limit(1000);
  if (error) throw error;
  return commonLabour(data.map((l) => ({ description: l.description, amount: Number(l.amount) })));
}

export type MechanicLabourDTO = { mechanicId: string | null; name: string | null; jobs: number; labour: number };

/** Labour booked per mechanic in the range, biggest first; lines with no mechanic come back with a null name. */
export async function labourByMechanic(from: string, to: string): Promise<MechanicLabourDTO[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("gr_labour_by_mechanic", { p_from: from, p_to: to });
  if (error) throw new Error("report_unavailable");
  return (data ?? []).map((m) => ({ mechanicId: m.mechanic_id, name: m.mechanic_name, jobs: m.jobs, labour: Number(m.labour) }));
}

/** RLS refusals and the RPC's "forbidden" both mean only an owner or manager may do this. */
function serviceFailure(message: string | undefined): Result<never> {
  if (message && /row-level security|forbidden|permission denied/.test(message)) return { ok: false, error: "not_allowed" };
  return failure(message);
}

export type ServicePlanDTO = {
  vehicleId: string;
  plate: string;
  customerName: string | null;
  phone: string | null;
  everyKm: number | null;
  everyMonths: number | null;
  lastKm: number | null;
  lastDate: string | null;
  nextKm: number | null;
  nextDate: string | null;
  /** The newest odometer reading on any of the car's job cards, open ones too. */
  currentKm: number | null;
  remindedAt: string | null;
};

type ServiceDueRow = Database["public"]["Views"]["gr_service_due"]["Row"];
const toPlan = (r: ServiceDueRow): ServicePlanDTO => ({
  vehicleId: r.vehicle_id ?? "",
  plate: r.plate ?? "",
  customerName: r.customer_name,
  phone: r.phone,
  everyKm: r.every_km,
  everyMonths: r.every_months,
  lastKm: r.last_km,
  lastDate: r.last_date,
  nextKm: r.next_km,
  nextDate: r.next_date,
  currentKm: r.current_km,
  remindedAt: r.reminded_at,
});
const SERVICE_COLUMNS = "vehicle_id, plate, customer_name, phone, every_km, every_months, last_km, last_date, next_km, next_date, current_km, reminded_at";

/** The car's service plan with its last service and next due point, or null when it has none. */
export async function getServicePlan(vehicleId: string): Promise<ServicePlanDTO | null> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("gr_service_due").select(SERVICE_COLUMNS).eq("vehicle_id", vehicleId).maybeSingle();
  if (error) throw error;
  return data ? toPlan(data as ServiceDueRow) : null;
}

/** Every odometer reading on the garage's job cards (cancelled jobs left out), for the km estimates. */
export async function listOdometerReadings(): Promise<{ vehicleId: string; at: string; km: number }[]> {
  const supabase = await createClient();
  const { rows: data } = await readPages(
    (from, to) =>
      supabase
        .from("gr_job_cards")
        .select("vehicle_id, opened_at, odometer_km")
        .not("odometer_km", "is", null)
        .neq("status", "cancelled")
        .order("opened_at", { ascending: false })
        .order("id")
        .range(from, to),
    50_000,
  );
  return data.flatMap((r) => (r.odometer_km != null ? [{ vehicleId: r.vehicle_id, at: r.opened_at, km: r.odometer_km }] : []));
}

/** Every car with a service plan, soonest due first (cars never handed over last). */
export async function listServicePlans(): Promise<ServicePlanDTO[]> {
  const supabase = await createClient();
  const { rows } = await readPages(
    (from, to) =>
      supabase
        .from("gr_service_due")
        .select(SERVICE_COLUMNS)
        .order("next_date", { ascending: true, nullsFirst: false })
        .order("plate")
        .order("vehicle_id")
        .range(from, to),
    10_000,
  );
  return (rows as ServiceDueRow[]).map(toPlan);
}

/** Owner/manager (RLS): set or change the car's plan. */
export async function saveServicePlan(vehicleId: string, everyKm: number | null, everyMonths: number | null): Promise<Result> {
  const supabase = await createClient();
  const { error } = await supabase
    .from("gr_service_plans")
    .upsert({ vehicle_id: vehicleId, every_km: everyKm, every_months: everyMonths, updated_at: new Date().toISOString() }, { onConflict: "tenant_id,vehicle_id" });
  return error ? serviceFailure(error.message) : { ok: true, data: undefined };
}

export async function removeServicePlan(vehicleId: string): Promise<Result> {
  const supabase = await createClient();
  const { error } = await supabase.from("gr_service_plans").delete().eq("vehicle_id", vehicleId);
  return error ? serviceFailure(error.message) : { ok: true, data: undefined };
}

/** Owner/manager: one SMS per car due within `days` (each due point once); returns how many were queued. */
export async function queueServiceReminders(days: number): Promise<Result<number>> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("gr_queue_service_reminders", { p_days: days });
  return error ? serviceFailure(error.message) : { ok: true, data: data ?? 0 };
}

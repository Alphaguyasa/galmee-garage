import "server-only";
import { cashDay, type CashDay } from "@/lib/galmee/cash-day";
import { readByIds, readPages } from "@/lib/read-pages";
import { shiftDay } from "@/lib/galmee/eth-calendar";
import { createClient } from "@/lib/supabase/server";
import { takenBackBetween } from "./money-fixes";
import { getSession } from "./session";

/** Every payment recorded on one day (Addis Ababa). Staff get only what they took in themselves (`mine`: their name). */
export async function getCashDay(day: string): Promise<{ cash: CashDay; names: Map<string, string>; mine: string | null }> {
  const { profile, userId } = await getSession();
  const mineOnly = profile.role !== "owner" && profile.role !== "manager";
  const supabase = await createClient();
  const { rows, capped } = await readPages((from, to) => {
    let query = supabase
      .from("payments")
      .select("id, user_id, amount, method")
      .gte("created_at", `${day}T00:00:00+03:00`)
      .lt("created_at", `${shiftDay(day, 1)}T00:00:00+03:00`);
    if (mineOnly) query = query.eq("user_id", userId);
    return query.order("id").range(from, to);
  }, 20_000);
  // A total with payments missing would be a wrong number shown as a right one.
  if (capped) throw new Error("cash_day_too_many_payments");
  // A payment taken back leaves the drawer on the day it was taken back, from the person who had taken it in.
  const back = (await takenBackBetween(day, day)).filter((b) => !mineOnly || b.userId === userId);
  // read-ok: only the names beside the figures; a line without one stays right.
  const { data: people } = await supabase.from("profiles").select("user_id, full_name");
  return {
    // Every payment here is for a job or an old job debt; the sheet does not split them.
    cash: {
      ...cashDay([
        ...rows.map((p) => ({ userId: p.user_id, amount: Number(p.amount), method: p.method, current: true })),
        ...back.map((b) => ({ ...b, current: true })),
      ]),
      count: rows.length,
    },
    names: new Map((people ?? []).map((p) => [p.user_id, p.full_name])),
    mine: mineOnly ? profile.fullName : null,
  };
}

export type MoneyRow = { at: string; amount: number; method: string; reference: string | null; /** The job it was paid for; null for an old debt paid back. */ jobNo: number | null; plate: string | null; by: string | null };

/** Every payment of the days from..to (both included), with payments taken back as negative amounts. Null for staff. */
export async function listMoney(from: string, to: string): Promise<MoneyRow[] | null> {
  const { profile } = await getSession();
  if (profile.role !== "owner" && profile.role !== "manager") return null;
  const supabase = await createClient();
  const [paid, back, people] = await Promise.all([
    readPages(
      (a, b) =>
        supabase.from("payments").select("id, user_id, amount, method, reference, ref_table, ref_id, created_at").gte("created_at", `${from}T00:00:00+03:00`).lt("created_at", `${shiftDay(to, 1)}T00:00:00+03:00`).order("created_at").order("id").range(a, b),
      50_000,
    ),
    takenBackBetween(from, to),
    supabase.from("profiles").select("user_id, full_name"),
  ]);
  if (paid.capped) throw new Error("money_too_many_payments");
  const jobIds = [...new Set(paid.rows.flatMap((p) => (p.ref_table === "gr_job_cards" && p.ref_id ? [p.ref_id] : [])))];
  const jobs = await readByIds(jobIds, (some, a, b) => supabase.from("gr_job_cards").select("id, job_no, gr_vehicles(plate)").in("id", some).order("id").range(a, b));
  const job = new Map(jobs.map((j) => [j.id, j]));
  // read-ok: only the names beside the figures; a line without one stays right.
  const names = new Map((people.data ?? []).map((p) => [p.user_id, p.full_name]));
  const who = (id: string | null) => (id && names.get(id)) || null;
  return [
    ...paid.rows.map((p) => {
      const j = p.ref_id ? job.get(p.ref_id) : undefined;
      return { at: p.created_at, amount: Number(p.amount), method: p.method as string, reference: p.reference, jobNo: j?.job_no ?? null, plate: j?.gr_vehicles?.plate ?? null, by: who(p.user_id) };
    }),
    ...back.map((b) => ({ at: b.at, amount: b.amount, method: b.method, reference: null, jobNo: null, plate: null, by: who(b.userId) })),
  ];
}

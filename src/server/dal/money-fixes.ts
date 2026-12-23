import "server-only";
import { garageErrorKey } from "@/lib/garage-errors";
import { shiftDay } from "@/lib/galmee/eth-calendar";
import { createClient } from "@/lib/supabase/server";
import type { Result } from "@/server/dal/garage";

/**
 * Discounts and payments taken back (gr_money_fixes). Their columns and functions are newer than the generated types,
 * and a database without them answers with an error: then nothing here is offered and every screen works as before.
 */
type Answer = PromiseLike<{ data: unknown; error: { message: string; code?: string } | null }>;
type Filter = Answer & { eq(c: string, v: string): Filter; not(c: string, op: "is", v: null): Filter; gte(c: string, v: string): Filter; lt(c: string, v: string): Filter; maybeSingle(): Answer };
type Db = { rpc(fn: string, args: Record<string, unknown>): Answer; from(table: string): { select(columns: string): Filter } };
const db = async () => (await createClient()) as unknown as Db;

export type JobFixes = { discountReason: string | null; /** Payment id -> why it was taken back. */ takenBack: Map<string, string> };

/** What the job card needs to offer both, or null when the database does not know them. */
export async function getJobFixes(job: string): Promise<JobFixes | null> {
  const supabase = await db();
  const [card, payments] = await Promise.all([
    supabase.from("gr_job_cards").select("discount_reason").eq("id", job).maybeSingle(),
    supabase.from("gr_job_payments").select("reverses_id, reason").eq("job_id", job).not("reverses_id", "is", null),
  ]);
  if (card.error || payments.error || !card.data) return null;
  const rows = payments.data as { reverses_id: string; reason: string }[];
  return {
    discountReason: (card.data as { discount_reason?: string | null }).discount_reason ?? null,
    takenBack: new Map(rows.filter((r) => r.reverses_id).map((r) => [r.reverses_id, r.reason])),
  };
}

const refused = (error: { message: string; code?: string }): Result<never> => ({ ok: false, error: error.code === "42501" ? "not_allowed" : garageErrorKey(error.message) });

export async function setDiscount(input: { job: string; amount: number; reason?: string }): Promise<Result> {
  const { error } = await (await db()).rpc("gr_set_discount", { p_job: input.job, p_amount: input.amount, p_reason: input.reason });
  return error ? refused(error) : { ok: true, data: undefined };
}

export async function takePaymentBack(input: { payment: string; reason: string }): Promise<Result> {
  const { error } = await (await db()).rpc("gr_reverse_payment", { p_payment: input.payment, p_reason: input.reason });
  return error ? refused(error) : { ok: true, data: undefined };
}

export type CorrectionDay = { day: string; discounts: number; cancelledCount: number; cancelled: number };

/** Discounts on cars handed over and payments taken back, per day; days without either are left out. */
export async function dailyCorrections(from: string, to: string): Promise<CorrectionDay[]> {
  const { data, error } = await (await db()).rpc("gr_daily_corrections", { p_from: from, p_to: to });
  if (error) return [];
  return (data as { day: string; discounts: number; cancelled_count: number; cancelled: number }[]).map((r) => ({
    day: r.day, discounts: Number(r.discounts), cancelledCount: r.cancelled_count, cancelled: Number(r.cancelled),
  }));
}

export type TakenBack = { userId: string | null; amount: number; method: string; at: string };

/** Payments taken back on the days from..to (Addis Ababa, both included): the amount is below zero, the person is the one who had taken it in. */
export async function takenBackBetween(from: string, to: string): Promise<TakenBack[]> {
  const { data, error } = await (await db())
    .from("gr_job_payments")
    .select("amount, method, created_at, payments(user_id)")
    .not("reverses_id", "is", null)
    .gte("created_at", `${from}T00:00:00+03:00`)
    .lt("created_at", `${shiftDay(to, 1)}T00:00:00+03:00`);
  if (error) return [];
  return (data as { amount: number; method: string; created_at: string; payments: { user_id: string | null } | null }[])
    .filter((r) => Number(r.amount) < 0)
    .map((r) => ({ userId: r.payments?.user_id ?? null, amount: Number(r.amount), method: r.method, at: r.created_at }));
}

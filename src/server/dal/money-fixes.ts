import "server-only";
import { garageErrorKey, isWriteHold } from "@/lib/garage-errors";
import { shiftDay } from "@/lib/galmee/eth-calendar";
import { readPages } from "@/lib/read-pages";
import { createClient } from "@/lib/supabase/server";
import type { Result } from "@/server/dal/garage";

// Discounts and payments taken back. They change what a day took in, so a read that failed is an error, never "nothing".

export type JobFixes = { discountReason: string | null; /** Payment id -> why it was taken back. */ takenBack: Map<string, string> };

export async function getJobFixes(job: string): Promise<JobFixes> {
  const supabase = await createClient();
  const [card, payments] = await Promise.all([
    supabase.from("gr_job_cards").select("discount_reason").eq("id", job).maybeSingle(),
    supabase.from("gr_job_payments").select("reverses_id, reason").eq("job_id", job).not("reverses_id", "is", null),
  ]);
  if (card.error || payments.error) throw new Error("load job fixes");
  return {
    discountReason: card.data?.discount_reason ?? null,
    takenBack: new Map(payments.data.flatMap((r) => (r.reverses_id ? [[r.reverses_id, r.reason ?? ""] as const] : []))),
  };
}

const refused = (error: { message: string; code?: string }): Result<never> => ({ ok: false, error: error.code === "42501" && !isWriteHold(error.message) ? "not_allowed" : garageErrorKey(error.message) });

export async function setDiscount(input: { job: string; amount: number; reason?: string }): Promise<Result> {
  const { error } = await (await createClient()).rpc("gr_set_discount", { p_job: input.job, p_amount: input.amount, p_reason: input.reason });
  return error ? refused(error) : { ok: true, data: undefined };
}

export async function takePaymentBack(input: { payment: string; reason: string }): Promise<Result> {
  const { error } = await (await createClient()).rpc("gr_reverse_payment", { p_payment: input.payment, p_reason: input.reason });
  return error ? refused(error) : { ok: true, data: undefined };
}

export type CorrectionDay = { day: string; discounts: number; cancelledCount: number; cancelled: number };

/** Discounts on cars handed over and payments taken back, per day; days without either are left out. */
export async function dailyCorrections(from: string, to: string): Promise<CorrectionDay[]> {
  const { data, error } = await (await createClient()).rpc("gr_daily_corrections", { p_from: from, p_to: to });
  if (error) throw new Error("load corrections");
  return data.map((r) => ({ day: r.day, discounts: Number(r.discounts), cancelledCount: r.cancelled_count, cancelled: Number(r.cancelled) }));
}

export type TakenBack = { userId: string | null; amount: number; method: string; at: string };

/** Payments taken back on the days from..to (Addis Ababa, both included): the amount is below zero, the person is the one who had taken it in. */
export async function takenBackBetween(from: string, to: string): Promise<TakenBack[]> {
  const supabase = await createClient();
  const { rows } = await readPages(
    (a, b) =>
      supabase
        .from("gr_job_payments")
        .select("id, amount, method, created_at, payments(user_id)")
        .not("reverses_id", "is", null)
        .gte("created_at", `${from}T00:00:00+03:00`)
        .lt("created_at", `${shiftDay(to, 1)}T00:00:00+03:00`)
        .order("created_at")
        .order("id")
        .range(a, b),
    20_000,
  );
  return rows.filter((r) => Number(r.amount) < 0).map((r) => ({ userId: r.payments?.user_id ?? null, amount: Number(r.amount), method: r.method, at: r.created_at }));
}

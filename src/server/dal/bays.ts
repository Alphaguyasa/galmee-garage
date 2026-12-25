import "server-only";
import { garageErrorKey, isWriteHold } from "@/lib/garage-errors";
import { dayStartUtc, shiftDay } from "@/lib/galmee/eth-calendar";
import { createClient } from "@/lib/supabase/server";
import type { Result } from "@/server/dal/garage";

export type BayDTO = { id: string; name: string; active: boolean };
export type BayBookingDTO = {
  id: string;
  bayId: string;
  startsAt: string;
  endsAt: string;
  note: string | null;
  job: { id: string; jobNo: number; plate: string; status: string; customer: string; phone: string | null } | null;
};

export async function listBays(activeOnly = true): Promise<BayDTO[]> {
  const supabase = await createClient();
  let q = supabase.from("gr_bays").select("id, name, active").order("name");
  if (activeOnly) q = q.eq("active", true);
  const { data, error } = await q;
  if (error) throw error;
  return data;
}

const BOOKING_COLUMNS = "id, bay_id, starts_at, ends_at, note, gr_job_cards(id, job_no, status, customers(name, phone), gr_vehicles(plate))";
type BookingRow = {
  id: string; bay_id: string; starts_at: string; ends_at: string; note: string | null;
  gr_job_cards: { id: string; job_no: number; status: string; customers: { name: string; phone: string | null } | null; gr_vehicles: { plate: string } | null } | null;
};
const toBooking = (b: BookingRow): BayBookingDTO => ({
  id: b.id,
  bayId: b.bay_id,
  startsAt: b.starts_at,
  endsAt: b.ends_at,
  note: b.note,
  job: b.gr_job_cards ? { id: b.gr_job_cards.id, jobNo: b.gr_job_cards.job_no, plate: b.gr_job_cards.gr_vehicles?.plate ?? "", status: b.gr_job_cards.status, customer: b.gr_job_cards.customers?.name ?? "", phone: b.gr_job_cards.customers?.phone ?? null } : null,
});

/** Live bookings that touch `day` (Addis Ababa) or the `days` that start there, also those that started the evening before. */
export async function listBayBookings(day: string, days = 1): Promise<BayBookingDTO[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("gr_bay_bookings")
    .select(BOOKING_COLUMNS)
    .is("cancelled_at", null)
    .lt("starts_at", dayStartUtc(shiftDay(day, days)))
    .gt("ends_at", dayStartUtc(day))
    .order("starts_at")
    .limit(1000);
  if (error) throw error;
  return (data as unknown as BookingRow[]).map(toBooking);
}

/** A job's bookings that are not over yet. */
export async function listJobBookings(jobId: string): Promise<BayBookingDTO[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("gr_bay_bookings")
    .select(BOOKING_COLUMNS)
    .eq("job_id", jobId)
    .is("cancelled_at", null)
    .gt("ends_at", new Date().toISOString())
    .order("starts_at")
    .limit(20);
  if (error) throw error;
  return (data as unknown as BookingRow[]).map(toBooking);
}

const done: Result = { ok: true, data: undefined };
function refused(error: { message: string; code?: string }): Result<never> {
  if (error.code === "23505") return { ok: false, error: "bay_exists" };
  if (error.code === "42501" && !isWriteHold(error.message)) return { ok: false, error: "not_allowed" };
  return { ok: false, error: garageErrorKey(error.message) };
}

/** Owner/manager (RLS). */
export async function addBay(name: string): Promise<Result> {
  const supabase = await createClient();
  const { error } = await supabase.from("gr_bays").insert({ name });
  return error ? refused(error) : done;
}

export async function renameBay(id: string, name: string): Promise<Result> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("gr_bays").update({ name }).eq("id", id).select("id");
  if (error) return refused(error);
  return data.length === 1 ? done : { ok: false, error: "not_allowed" };
}

export async function setBayActive(id: string, active: boolean): Promise<Result> {
  const supabase = await createClient();
  const { error } = await supabase.from("gr_bays").update({ active }).eq("id", id);
  return error ? refused(error) : done;
}

/**
 * A closed job needs its lift no more. Called off: every booking that is not over. Handed over: those that have not
 * begun; the one it is standing on stays, as the record of that hour. A booking that cannot be freed stays on the
 * list of the lifts, where it can be taken off by hand.
 */
export async function releaseJobBookings(jobId: string, status: "cancelled" | "delivered"): Promise<void> {
  const now = Date.now();
  const mine = await listJobBookings(jobId).catch(() => []);
  for (const b of mine) if (status === "cancelled" || new Date(b.startsAt).getTime() > now) await cancelBayBooking(b.id);
}

/** The database refuses a booking that overlaps another on the same bay. */
export async function bookBay(input: { bay: string; starts: string; ends: string; job?: string; note?: string }): Promise<Result> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("gr_book_bay", { p_bay: input.bay, p_starts: input.starts, p_ends: input.ends, p_job: input.job, p_note: input.note });
  return error ? refused(error) : done;
}

export async function cancelBayBooking(id: string): Promise<Result> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("gr_cancel_bay_booking", { p_id: id });
  return error ? refused(error) : done;
}

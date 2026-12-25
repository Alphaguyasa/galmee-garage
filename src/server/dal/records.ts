import "server-only";
import { garageErrorKey, isWriteHold } from "@/lib/garage-errors";
import { createClient } from "@/lib/supabase/server";
import { phoneOfOther, type OtherOwner, type Result } from "@/server/dal/garage";

const refused = (error: { message: string; code?: string }): Result<never> => ({
  ok: false,
  error: error.code === "42501" && !isWriteHold(error.message) ? "not_allowed" : error.code === "23505" ? "plate_exists" : garageErrorKey(error.message),
});
const done: Result = { ok: true, data: undefined };
/** The policies hide a row from someone who may not change it, so "no row changed" is an answer too. */
const gone: Result<never> = { ok: false, error: "not_found" };

export async function updateCustomer(input: { id: string; name: string; phone: string | null }): Promise<Result> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("customers").update({ name: input.name, phone: input.phone }).eq("id", input.id).select("id").maybeSingle();
  if (error) return refused(error);
  return data ? done : gone;
}

export async function updateVehicle(input: { id: string; plate: string; make: string | null; model: string | null; year: number | null; color: string | null; notes: string | null }): Promise<Result> {
  const { id, ...details } = input;
  const supabase = await createClient();
  const { data, error } = await supabase.from("gr_vehicles").update(details).eq("id", id).select("id").maybeSingle();
  if (error) return refused(error);
  return data ? done : gone;
}

/**
 * The car now belongs to someone else: the customer with this name and phone, or a new one. Only the car moves. Its earlier jobs,
 * and what is still owed on them, stay with the person who brought it then.
 */
export async function changeOwner(input: { id: string; name: string; phone: string }): Promise<Result | OtherOwner> {
  const supabase = await createClient();
  const other = await phoneOfOther(supabase, input.phone, input.name);
  if (other) return other;
  const known = await supabase.from("customers").select("id").eq("phone", input.phone).order("created_at").limit(1).maybeSingle();
  if (known.error) return refused(known.error);
  let owner = known.data?.id;
  if (!owner) {
    const added = await supabase.from("customers").insert({ name: input.name, phone: input.phone }).select("id").single();
    if (added.error) return refused(added.error);
    owner = added.data.id;
  }
  const { data, error } = await supabase.from("gr_vehicles").update({ customer_id: owner }).eq("id", input.id).select("id").maybeSingle();
  if (error) return refused(error);
  return data ? done : gone;
}

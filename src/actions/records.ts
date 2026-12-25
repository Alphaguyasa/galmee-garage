"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { ActionState } from "@/actions/garage";
import * as records from "@/server/dal/records";
import { getSession, getUserId } from "@/server/dal/session";
import { changeOwnerSchema, customerDetailsSchema, formToObject, vehicleDetailsSchema } from "@/server/validation";

// Owner and manager only; the database policies on both tables say the same.
async function requireManager(): Promise<ActionState> {
  if (!(await getUserId())) redirect("/login");
  const { profile } = await getSession();
  return profile.role === "staff" ? { error: "not_allowed" } : undefined;
}

/** The form error that names the field, when one does. */
const fieldError = (path: PropertyKey | undefined): ActionState => ({ error: path === "phone" ? "phone" : path === "year" ? "bad_year" : path === "plate" ? "bad_plate" : "form" });

// Names, phones and plates stand on nearly every screen.
const refresh = () => revalidatePath("/", "layout");

export async function updateCustomerAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const denied = await requireManager();
  if (denied) return denied;
  const parsed = customerDetailsSchema.safeParse(formToObject(formData, ["id", "name", "phone"]));
  if (!parsed.success) return fieldError(parsed.error.issues[0]?.path[0]);
  const result = await records.updateCustomer(parsed.data);
  if (!result.ok) return { error: result.error };
  refresh();
  return { done: true };
}

export async function updateVehicleAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const denied = await requireManager();
  if (denied) return denied;
  const parsed = vehicleDetailsSchema.safeParse(formToObject(formData, ["id", "plate", "make", "model", "year", "color", "notes"]));
  if (!parsed.success) return fieldError(parsed.error.issues[0]?.path[0]);
  const result = await records.updateVehicle(parsed.data);
  if (!result.ok) return { error: result.error };
  refresh();
  return { done: true };
}

export async function changeOwnerAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const denied = await requireManager();
  if (denied) return denied;
  const parsed = changeOwnerSchema.safeParse(formToObject(formData, ["id", "name", "phone"]));
  if (!parsed.success) return fieldError(parsed.error.issues[0]?.path[0]);
  const result = await records.changeOwner(parsed.data);
  if (!result.ok) return { error: result.error, who: "who" in result ? result.who : undefined };
  refresh();
  return { done: true };
}

"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { ActionState } from "@/actions/garage";
import { bookingTimes } from "@/lib/bays";
import * as bays from "@/server/dal/bays";
import { getSession, getUserId } from "@/server/dal/session";
import { bayActiveSchema, bayRenameSchema, baySchema, bookBaySchema, formToObject, uuidParam } from "@/server/validation";

async function requireLogin() {
  if (!(await getUserId())) redirect("/login");
}

async function requireManager(): Promise<ActionState> {
  await requireLogin();
  const { profile } = await getSession();
  return profile.role === "staff" ? { error: "not_allowed" } : undefined;
}

function refresh() {
  revalidatePath("/bays");
  revalidatePath("/work");
  revalidatePath("/settings");
  revalidatePath("/jobs/[id]", "page");
}

export async function addBayAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const denied = await requireManager();
  if (denied) return denied;
  const parsed = baySchema.safeParse(formToObject(formData, ["bayName"]));
  if (!parsed.success) return { error: "form" };
  const result = await bays.addBay(parsed.data.bayName);
  if (!result.ok) return { error: result.error };
  refresh();
  return { done: true };
}

export async function renameBayAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const denied = await requireManager();
  if (denied) return denied;
  const parsed = bayRenameSchema.safeParse(formToObject(formData, ["bay", "bayName"]));
  if (!parsed.success) return { error: "form" };
  const result = await bays.renameBay(parsed.data.bay, parsed.data.bayName);
  if (!result.ok) return { error: result.error };
  refresh();
  return { done: true };
}

export async function setBayActiveAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const denied = await requireManager();
  if (denied) return denied;
  const parsed = bayActiveSchema.safeParse(formToObject(formData, ["bay", "active"]));
  if (!parsed.success) return { error: "form" };
  const result = await bays.setBayActive(parsed.data.bay, parsed.data.active === "true");
  if (!result.ok) return { error: result.error };
  refresh();
  return { done: true };
}

export async function bookBayAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  await requireLogin();
  const parsed = bookBaySchema.safeParse(formToObject(formData, ["bay", "day", "start", "length", "job", "note"]));
  if (!parsed.success) return { error: "form" };
  const { bay, day, start, length, job, note } = parsed.data;
  const result = await bays.bookBay({ bay, job, note, ...bookingTimes(day, start, length) });
  if (!result.ok) return { error: result.error };
  refresh();
  return { done: true };
}

export async function cancelBayBookingAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  await requireLogin();
  const id = uuidParam.safeParse(formData.get("booking"));
  if (!id.success) return { error: "form" };
  const result = await bays.cancelBayBooking(id.data);
  if (!result.ok) return { error: result.error };
  refresh();
  return { done: true };
}

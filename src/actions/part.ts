"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getLocale } from "next-intl/server";
import type { ActionState } from "@/actions/garage";
import * as part from "@/server/dal/part";
import { getSession, getUserId } from "@/server/dal/session";
import { countStockSchema, formToObject, partActiveSchema, partDetailsSchema } from "@/server/validation";

async function requireManager(): Promise<ActionState> {
  if (!(await getUserId())) redirect("/login");
  const { profile } = await getSession();
  return profile.role === "staff" ? { error: "not_allowed" } : undefined;
}

function refresh() {
  revalidatePath("/parts");
  revalidatePath("/parts/[id]", "page");
  revalidatePath("/jobs/[id]", "page");
}

export async function updatePartAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const denied = await requireManager();
  if (denied) return denied;
  const parsed = partDetailsSchema.safeParse(formToObject(formData, ["item", "name", "sku", "unit", "price", "cost", "reorder"]));
  if (!parsed.success) return { error: "form" };
  const result = await part.updatePart(parsed.data, await getLocale());
  if (!result.ok) return { error: result.error };
  refresh();
  return { done: true };
}

export async function setPartActiveAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const denied = await requireManager();
  if (denied) return denied;
  const parsed = partActiveSchema.safeParse(formToObject(formData, ["item", "active"]));
  if (!parsed.success) return { error: "form" };
  const result = await part.setPartActive(parsed.data.item, parsed.data.active === "true");
  if (!result.ok) return { error: result.error };
  refresh();
  return { done: true };
}

export async function countStockAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const denied = await requireManager();
  if (denied) return denied;
  const parsed = countStockSchema.safeParse(formToObject(formData, ["item", "expected", "counted", "reason"]));
  if (!parsed.success) return { error: "bad_count" };
  const result = await part.countStock(parsed.data);
  // A refused count may still have found the stock changed: show the number of now either way.
  refresh();
  return result.ok ? { done: true } : { error: result.error };
}

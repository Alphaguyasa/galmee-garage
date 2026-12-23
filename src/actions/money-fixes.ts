"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { ActionState } from "@/actions/garage";
import * as fixes from "@/server/dal/money-fixes";
import { getSession, getUserId } from "@/server/dal/session";
import { discountSchema, formToObject, takeBackSchema } from "@/server/validation";

async function requireManager(): Promise<ActionState> {
  if (!(await getUserId())) redirect("/login");
  const { profile } = await getSession();
  return profile.role === "staff" ? { error: "not_allowed" } : undefined;
}

export async function setDiscountAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const denied = await requireManager();
  if (denied) return denied;
  const parsed = discountSchema.safeParse(formToObject(formData, ["job", "amount", "reason"]));
  if (!parsed.success) return { error: "bad_amount" };
  const { job, amount, reason } = parsed.data;
  if (amount > 0 && !reason) return { error: "reason_required" };
  const result = await fixes.setDiscount({ job, amount, reason });
  if (!result.ok) return { error: result.error };
  // The bill changes on the job, the yard board, the unpaid list and the customer's page.
  revalidatePath("/", "layout");
  return { done: true };
}

export async function takePaymentBackAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const denied = await requireManager();
  if (denied) return denied;
  const parsed = takeBackSchema.safeParse(formToObject(formData, ["payment", "reason"]));
  if (!parsed.success) return { error: "reason_required" };
  const result = await fixes.takePaymentBack(parsed.data);
  if (!result.ok) return { error: result.error };
  revalidatePath("/", "layout");
  return { done: true };
}

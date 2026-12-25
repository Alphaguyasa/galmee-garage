"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { ActionState } from "@/actions/garage";
import type { Result } from "@/server/dal/garage";
import { recordCashMove } from "@/server/dal/cash-moves";
import { getSession, getUserId } from "@/server/dal/session";
import { addShop, editShop, recordShopEntry, strikeOutShopEntry } from "@/server/dal/shops";
import { formToObject, shopEditSchema, shopEntrySchema, shopSchema, shopStrikeSchema } from "@/server/validation";

async function allowed(): Promise<boolean> {
  if (!(await getUserId())) redirect("/login");
  return (await getSession()).profile.role !== "staff";
}

function answer(result: Result): ActionState {
  if (!result.ok) return { error: result.error };
  revalidatePath("/shops", "layout");
  revalidatePath("/parts");
  return { done: true };
}

export async function addShopAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  if (!(await allowed())) return { error: "not_allowed" };
  const parsed = shopSchema.safeParse(formToObject(formData, ["shopName", "shopPhone", "shopNote"]));
  if (!parsed.success) return { error: parsed.error.issues[0]?.path[0] === "shopPhone" ? "phone" : "form" };
  const { shopName, shopPhone, shopNote } = parsed.data;
  return answer(await addShop({ name: shopName, phone: shopPhone ?? null, note: shopNote ?? null }));
}

export async function editShopAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  if (!(await allowed())) return { error: "not_allowed" };
  const parsed = shopEditSchema.safeParse(formToObject(formData, ["shop", "shopName", "shopPhone", "shopNote"]));
  if (!parsed.success) return { error: parsed.error.issues[0]?.path[0] === "shopPhone" ? "phone" : "form" };
  const { shop, shopName, shopPhone, shopNote } = parsed.data;
  return answer(await editShop(shop, { name: shopName, phone: shopPhone ?? null, note: shopNote ?? null, active: formData.get("hidden") !== "on" }));
}

/** Parts taken on credit, or money paid. Cash out of the drawer is written down there too, so the evening count agrees. */
export async function shopEntryAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  if (!(await allowed())) return { error: "not_allowed" };
  const parsed = shopEntrySchema.safeParse(formToObject(formData, ["shop", "kind", "amount", "day", "due", "method", "note", "clientRef"]));
  if (!parsed.success) return { error: parsed.error.issues[0]?.path[0] === "amount" ? "bad_amount" : "form" };
  const e = parsed.data;
  if (e.kind === "payment" && !e.method) return { error: "form" };
  const result = await recordShopEntry({ ...e, due: e.due ?? null, method: e.method ?? null, note: e.note ?? null });
  if (result.ok && e.kind === "payment" && e.method === "cash" && formData.get("drawer") === "on") {
    // The same reference: trying again after a broken answer writes neither of the two twice.
    const name = String(formData.get("shopName") ?? "").trim().slice(0, 120);
    const move = await recordCashMove({ kind: "expense", category: "supplies", amount: e.amount, method: "cash", note: [name, e.note].filter(Boolean).join(", ").slice(0, 200), day: e.day, clientRef: e.clientRef });
    revalidatePath("/cash");
    revalidatePath("/money-out");
    if (!move.ok) {
      answer(result);
      return { error: "drawer_not" };
    }
  }
  return answer(result);
}

export async function strikeOutShopEntryAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  if (!(await allowed())) return { error: "not_allowed" };
  const parsed = shopStrikeSchema.safeParse(formToObject(formData, ["entry", "reason"]));
  if (!parsed.success) return { error: "reason_required" };
  revalidatePath("/cash");
  revalidatePath("/money-out");
  return answer(await strikeOutShopEntry(parsed.data.entry, parsed.data.reason));
}

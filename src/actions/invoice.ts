"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { ActionState } from "@/actions/garage";
import { sendInvoiceTelegram } from "@/server/dal/invoice-telegram";
import { getUserId } from "@/server/dal/session";
import { uuidParam } from "@/server/validation";

/** The invoice once more to the customer's Telegram. Anybody in the garage may, as with printing it. */
export async function sendInvoiceAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  if (!(await getUserId())) redirect("/login");
  const job = uuidParam.safeParse(formData.get("job"));
  if (!job.success) return { error: "form" };
  const result = await sendInvoiceTelegram(job.data, false);
  if (!result.ok) return { error: result.error };
  revalidatePath("/jobs/[id]/invoice", "page");
  return { done: true };
}

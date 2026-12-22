"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { ActionState } from "@/actions/garage";
import * as approvals from "@/server/dal/approvals";
import { getSession, getUserId } from "@/server/dal/session";
import { approvalLineSchema, approvalSchema, formToObject, reverseSchema } from "@/server/validation";

async function requireLogin() {
  if (!(await getUserId())) redirect("/login");
}

function refreshJob(job: string) {
  revalidatePath("/");
  revalidatePath("/unpaid");
  revalidatePath(`/jobs/${job}`, "layout");
}

/** Anyone in the garage may write down what the customer said. */
export async function logApprovalAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  await requireLogin();
  const parsed = approvalSchema.safeParse(formToObject(formData, ["job", "body", "amount", "answer", "note", "clientRef"]));
  if (!parsed.success) {
    const field = parsed.error.issues[0]?.path[0];
    return { error: field === "amount" ? "bad_amount" : field === "note" ? "note_required" : field === "answer" ? "bad_answer" : "form" };
  }
  const { answer, ...rest } = parsed.data;
  const result = await approvals.logApproval({ ...rest, approved: answer === "yes" });
  if (!result.ok) return { error: result.error };
  refreshJob(rest.job);
  return { done: true };
}

export async function putApprovalOnJobAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  await requireLogin();
  const parsed = approvalLineSchema.safeParse(formToObject(formData, ["job", "id", "line", "clientRef"]));
  if (!parsed.success) return { error: "form" };
  const result = await approvals.putApprovalOnJob(parsed.data);
  // The labour line may be in even when tying it failed, so the page is always read again.
  refreshJob(parsed.data.job);
  return result.ok ? { done: true } : { error: result.error };
}

export async function cancelApprovalAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  await requireLogin();
  const { profile } = await getSession();
  if (profile.role === "staff") return { error: "not_allowed" };
  const parsed = reverseSchema.safeParse(formToObject(formData, ["job", "id"]));
  if (!parsed.success) return { error: "form" };
  const result = await approvals.cancelApproval(parsed.data.id);
  if (!result.ok) return { error: result.error };
  refreshJob(parsed.data.job);
  return { done: true };
}

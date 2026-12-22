"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { ActionState } from "@/actions/garage";
import { deleteJobPhoto } from "@/server/dal/photos";
import { getSession, getUserId } from "@/server/dal/session";
import { formToObject, reverseSchema } from "@/server/validation";

export async function deletePhotoAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  if (!(await getUserId())) redirect("/login");
  const { profile } = await getSession();
  if (profile.role === "staff") return { error: "not_allowed" };
  const parsed = reverseSchema.safeParse(formToObject(formData, ["job", "id"]));
  if (!parsed.success) return { error: "form" };
  const result = await deleteJobPhoto(parsed.data.id);
  if (!result.ok) return { error: result.error };
  revalidatePath(`/jobs/${parsed.data.job}`);
  return { done: true };
}

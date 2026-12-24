"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { ActionState } from "@/actions/garage";
import { setPromise } from "@/server/dal/promises";
import { getUserId } from "@/server/dal/session";
import { formToObject, promiseSchema } from "@/server/validation";

/** Any role may promise; an empty day takes the promise off. */
export async function promiseAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  if (!(await getUserId())) redirect("/login");
  const parsed = promiseSchema.safeParse(formToObject(formData, ["job", "readyOn", "readyTime"]));
  if (!parsed.success) return { error: "form" };
  const { job, readyOn, readyTime } = parsed.data;
  const result = await setPromise({ job, on: readyOn, time: readyOn ? readyTime : null });
  if (!result.ok) return { error: result.error };
  revalidatePath("/", "layout");
  return { done: true };
}

"use server";

import { createHash } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { releaseJobBookings } from "@/server/dal/bays";
import * as garage from "@/server/dal/garage";
import { sendInvoiceTelegram } from "@/server/dal/invoice-telegram";
import * as statusLink from "@/server/dal/status-link";
import { getSession, getUserId } from "@/server/dal/session";
import { parseServicePlan } from "@/lib/service-plan";
import { MAX_IMPORT_CHARS, planPartImport } from "@/lib/part-import";
import { canRepeat, repeatLines } from "@/lib/repeat-lines";
import { planVehicleImport } from "@/lib/vehicle-import";
import { addisToday } from "@/lib/report-range";
import { getTranslations } from "next-intl/server";
import {
  addLabourSchema,
  addPartSchema,
  formToObject,
  itemSchema,
  mechanicIdSchema,
  mechanicSchema, mechanicUpdateSchema,
  newJobSchema,
  partCostSchema,
  receiveSchema,
  repeatVisitSchema,
  reverseSchema,
  setStatusSchema,
  updateJobSchema,
  uuidParam,
} from "@/server/validation";

/** `error` is a key in the `errors` message namespace. */
export type ActionState = { error?: string; /** The name an error speaks of. */ who?: string; done?: boolean; count?: number } | undefined;

// Server Actions are public endpoints: every one checks the login and validates; the RPCs re-check tenant and role.
async function requireLogin() {
  if (!(await getUserId())) redirect("/login");
}

/** Owner or manager only: the same people the page shows these forms to. */
async function requireManager(): Promise<ActionState> {
  await requireLogin();
  const { profile } = await getSession();
  return profile.role === "staff" ? { error: "not_allowed" } : undefined;
}

function refreshJob(job: string) {
  revalidatePath("/");
  revalidatePath("/work");
  revalidatePath("/unpaid");
  revalidatePath("/parts");
  revalidatePath(`/jobs/${job}`);
}

export async function openJobAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  await requireLogin();
  const parsed = newJobSchema.safeParse(formToObject(formData, ["plate", "complaint", "customerName", "customerPhone", "make", "model", "mechanic", "odometer", "clientRef"]));
  if (!parsed.success) return { error: parsed.error.issues[0]?.path[0] === "customerPhone" ? "phone" : "form" };
  const result = await garage.openJob(parsed.data);
  if (!result.ok) return { error: result.error, who: "who" in result ? result.who : undefined };
  revalidatePath("/");
  redirect(`/jobs/${result.data}`);
}

export async function addPartAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  await requireLogin();
  const parsed = addPartSchema.safeParse(formToObject(formData, ["job", "item", "qty", "unitPrice", "clientRef"]));
  if (!parsed.success) return { error: "form" };
  const result = await garage.addPart(parsed.data);
  if (!result.ok) return { error: result.error };
  refreshJob(parsed.data.job);
  return { done: true };
}

export async function reversePartAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  await requireLogin();
  const parsed = reverseSchema.safeParse(formToObject(formData, ["job", "id"]));
  if (!parsed.success) return { error: "form" };
  const result = await garage.reversePart(parsed.data.id);
  if (!result.ok) return { error: result.error };
  refreshJob(parsed.data.job);
  return { done: true };
}

/** Owner or manager: the buying cost of one part line, also after hand-over (the supplier's bill often comes later). */
export async function setPartCostAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const denied = await requireManager();
  if (denied) return denied;
  const parsed = partCostSchema.safeParse(formToObject(formData, ["job", "id", "cost"]));
  if (!parsed.success) return { error: "bad_amount" };
  const result = await garage.setPartCost(parsed.data.id, parsed.data.cost);
  if (!result.ok) return { error: result.error };
  refreshJob(parsed.data.job);
  return { done: true };
}

export async function addLabourAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  await requireLogin();
  const parsed = addLabourSchema.safeParse(formToObject(formData, ["job", "description", "amount", "mechanic", "clientRef"]));
  if (!parsed.success) return { error: "form" };
  const result = await garage.addLabour(parsed.data);
  if (!result.ok) return { error: result.error };
  refreshJob(parsed.data.job);
  return { done: true };
}

/** One id per line of one form, the same on a retry, so a double tap or a lost answer adds nothing twice. */
function lineRef(formRef: string, line: string): string {
  const h = createHash("sha256").update(`${formRef}:${line}`).digest("hex");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-4${h.slice(13, 16)}-8${h.slice(17, 20)}-${h.slice(20, 32)}`;
}

/** Puts the ticked parts and work of an earlier visit on this job: parts at today's price, from today's stock. */
export async function repeatVisitAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  await requireLogin();
  const parsed = repeatVisitSchema.safeParse({ ...formToObject(formData, ["job", "source", "clientRef"]), line: formData.getAll("line") });
  if (!parsed.success) return { error: formData.getAll("line").length === 0 ? "nothing_ticked" : "form" };
  const { job, source, clientRef } = parsed.data;
  const ticked = new Set(parsed.data.line);
  // What is on the job, in stock and on the price list is read again here; the form only says which lines.
  const [lines, parts] = await Promise.all([garage.listJobLines([source, job], "en"), garage.listParts("en")]);
  const from = lines.get(source);
  const now = lines.get(job);
  if (!from || !now) return { error: "form" };
  const todo = repeatLines(from, now, parts).filter((l) => ticked.has(l.id) && canRepeat(l));
  let refused: string | undefined;
  for (const l of todo) {
    const ref = lineRef(clientRef, l.id);
    const result = l.kind === "part" ? await garage.addPart({ job, item: l.id, qty: l.qty, clientRef: ref }) : await garage.addLabour({ job, description: l.label, amount: l.amount, clientRef: ref });
    if (!result.ok) refused = result.error;
  }
  refreshJob(job);
  // Whatever was refused stays in the list, with the reason under it.
  return refused ? { error: refused } : { done: true };
}

export async function reverseLabourAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  await requireLogin();
  const parsed = reverseSchema.safeParse(formToObject(formData, ["job", "id"]));
  if (!parsed.success) return { error: "form" };
  const result = await garage.reverseLabour(parsed.data.id);
  if (!result.ok) return { error: result.error };
  refreshJob(parsed.data.job);
  return { done: true };
}

export async function updateJobAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  await requireLogin();
  const parsed = updateJobSchema.safeParse(formToObject(formData, ["job", "mechanic", "workDone", "odometer"]));
  if (!parsed.success) return { error: "form" };
  const result = await garage.updateJob(parsed.data);
  if (!result.ok) return { error: result.error };
  refreshJob(parsed.data.job);
  return { done: true };
}

export async function setStatusAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  await requireLogin();
  const parsed = setStatusSchema.safeParse(formToObject(formData, ["job", "status", "due"]));
  if (!parsed.success) return { error: "form" };
  const result = await garage.setJobStatus(parsed.data);
  if (!result.ok) return { error: result.error };
  if (parsed.data.status === "cancelled" || parsed.data.status === "delivered") {
    await releaseJobBookings(parsed.data.job, parsed.data.status);
    // The car is handed over whatever happens here: a customer without Telegram gets the paper, as before.
    if (parsed.data.status === "delivered") await sendInvoiceTelegram(parsed.data.job, true).catch(() => null);
    revalidatePath("/bays");
  }
  refreshJob(parsed.data.job);
  return { done: true };
}

export async function addMechanicAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const denied = await requireManager();
  if (denied) return denied;
  const parsed = mechanicSchema.safeParse(formToObject(formData, ["name", "phone"]));
  if (!parsed.success) return { error: parsed.error.issues[0]?.path[0] === "phone" ? "phone" : "form" };
  const result = await garage.addMechanic(parsed.data);
  if (!result.ok) return { error: result.error };
  revalidatePath("/settings");
  return { done: true };
}

export async function updateMechanicAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const denied = await requireManager();
  if (denied) return denied;
  const parsed = mechanicUpdateSchema.safeParse(formToObject(formData, ["mechanic", "name", "phone"]));
  if (!parsed.success) return { error: parsed.error.issues[0]?.path[0] === "phone" ? "phone" : "form" };
  const result = await garage.updateMechanic(parsed.data);
  if (!result.ok) return { error: result.error };
  // The name stands on jobs, the work list and the pay sheet.
  revalidatePath("/", "layout");
  return { done: true };
}

export async function setMechanicActiveAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const denied = await requireManager();
  if (denied) return denied;
  const parsed = mechanicIdSchema.safeParse(formToObject(formData, ["mechanic", "active"]));
  if (!parsed.success) return { error: "form" };
  const result = await garage.setMechanicActive({ mechanic: parsed.data.mechanic, active: parsed.data.active === "true" });
  if (!result.ok) return { error: result.error };
  revalidatePath("/settings");
  return { done: true };
}

export async function addItemAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const denied = await requireManager();
  if (denied) return denied;
  const parsed = itemSchema.safeParse(formToObject(formData, ["name", "sku", "unit", "price", "cost", "reorder", "openingQty"]));
  if (!parsed.success) return { error: "form" };
  const result = await garage.addPartItem(parsed.data);
  if (!result.ok) return { error: result.error };
  revalidatePath("/parts");
  return { done: true };
}

export type PartImportState = { error?: string; added?: number; skipped?: number; failed?: number; stockFailed?: number } | undefined;

/** Adds the parts of a CSV file. The plan is made again here from the text, never trusted from the page. */
export async function importPartsAction(_prev: PartImportState, formData: FormData): Promise<PartImportState> {
  const denied = await requireManager();
  if (denied) return { error: "errorRole" };
  const csv = formData.get("csv");
  if (typeof csv !== "string" || csv.trim() === "") return { error: "errorEmpty" };
  if (csv.length > MAX_IMPORT_CHARS) return { error: "errorTooBig" };
  const plan = planPartImport(csv, await garage.listKnownParts());
  if (plan.rows.length === 0) return { error: "errorNothing" };
  const t = await getTranslations("partsPage");
  const { added, failed, stockFailed } = await garage.importParts(plan.rows, t("unitDefault"));
  if (added === 0) return { error: "errorSave" };
  revalidatePath("/parts");
  return { added, skipped: plan.problems.length, failed, stockFailed };
}

export type VehicleImportState = { error?: string; added?: number; skipped?: number; failed?: number } | undefined;

/** Adds the cars and owners of a CSV file; planned again here from the text, like the parts import. */
export async function importVehiclesAction(_prev: VehicleImportState, formData: FormData): Promise<VehicleImportState> {
  const denied = await requireManager();
  if (denied) return { error: "errorRole" };
  const csv = formData.get("csv");
  if (typeof csv !== "string" || csv.trim() === "") return { error: "errorEmpty" };
  if (csv.length > MAX_IMPORT_CHARS) return { error: "errorTooBig" };
  const plan = planVehicleImport(csv, await garage.listKnownPlates(), Number(addisToday().slice(0, 4)));
  if (plan.rows.length === 0) return { error: "errorNothing" };
  const { added, existing, failed } = await garage.importVehicles(plan.rows);
  if (added === 0 && existing === 0) return { error: "errorSave" };
  revalidatePath("/");
  return { added, skipped: plan.problems.length + existing, failed };
}

export async function receiveStockAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const denied = await requireManager();
  if (denied) return denied;
  const parsed = receiveSchema.safeParse(formToObject(formData, ["item", "qty", "cost", "clientRef"]));
  if (!parsed.success) return { error: "form" };
  const result = await garage.receiveStock(parsed.data);
  if (!result.ok) return { error: result.error };
  revalidatePath("/parts");
  revalidatePath("/parts/[id]", "page");
  return { done: true };
}

export async function loadDemoDataAction(): Promise<ActionState> {
  await requireLogin();
  const result = await garage.loadDemoData();
  if (!result.ok) return { error: result.error };
  revalidatePath("/");
  revalidatePath("/parts");
  return { done: true };
}

/** The demo garage only: back to the scripted state. The database checks the owner and the business name again. */
export async function resetDemoAction(): Promise<ActionState> {
  await requireLogin();
  const result = await garage.resetDemo();
  if (!result.ok) return { error: result.error };
  revalidatePath("/", "layout");
  return { done: true };
}

export async function shareStatusLinkAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  await requireLogin();
  const job = uuidParam.safeParse(formData.get("job"));
  if (!job.success) return { error: "form" };
  const result = await statusLink.createStatusLink(job.data);
  if (!result.ok) return { error: result.error };
  revalidatePath(`/jobs/${job.data}`);
  return { done: true };
}

export async function revokeStatusLinkAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  await requireLogin();
  const job = uuidParam.safeParse(formData.get("job"));
  if (!job.success) return { error: "form" };
  const result = await statusLink.revokeStatusLink(job.data);
  if (!result.ok) return { error: result.error };
  revalidatePath(`/jobs/${job.data}`);
  return { done: true };
}

async function requireOwnerOrManager(): Promise<boolean> {
  const { profile } = await getSession();
  return profile.role === "owner" || profile.role === "manager";
}

/** Owner/manager: set the car's service interval (km and/or months). */
export async function saveServicePlanAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const denied = await requireManager();
  if (denied) return denied;
  if (!(await requireOwnerOrManager())) return { error: "not_allowed" };
  const vehicle = uuidParam.safeParse(formData.get("vehicle"));
  if (!vehicle.success) return { error: "form" };
  const plan = parseServicePlan(String(formData.get("everyKm") ?? ""), String(formData.get("everyMonths") ?? ""));
  if (!plan.ok) return { error: plan.error };
  const result = await garage.saveServicePlan(vehicle.data, plan.everyKm, plan.everyMonths);
  if (!result.ok) return { error: result.error };
  revalidatePath(`/vehicles/${vehicle.data}`);
  revalidatePath("/vehicles/service");
  return { done: true };
}

export async function removeServicePlanAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const denied = await requireManager();
  if (denied) return denied;
  if (!(await requireOwnerOrManager())) return { error: "not_allowed" };
  const vehicle = uuidParam.safeParse(formData.get("vehicle"));
  if (!vehicle.success) return { error: "form" };
  const result = await garage.removeServicePlan(vehicle.data);
  if (!result.ok) return { error: result.error };
  revalidatePath(`/vehicles/${vehicle.data}`);
  revalidatePath("/vehicles/service");
  return { done: true };
}

/** Owner/manager: queue the service-due SMS for cars due within 7 days. */
export async function sendServiceRemindersAction(): Promise<ActionState> {
  const denied = await requireManager();
  if (denied) return denied;
  if (!(await requireOwnerOrManager())) return { error: "not_allowed" };
  const result = await garage.queueServiceReminders(7);
  if (!result.ok) return { error: result.error };
  revalidatePath("/vehicles/service");
  return { done: true, count: result.data };
}

import "server-only";
import type { Approval, ApprovalStatus } from "@/lib/approvals";
import { garageErrorKey, isWriteHold } from "@/lib/garage-errors";
import { createClient } from "@/lib/supabase/server";
import { addLabour, type Result } from "@/server/dal/garage";

const refused = (error: { message: string; code?: string }): { ok: false; error: string } => ({
  ok: false,
  error: error.code === "42501" && !isWriteHold(error.message) ? "not_allowed" : garageErrorKey(error.message),
});

/** What the customer of this job was asked and answered, oldest first. */
export async function listApprovals(job: string): Promise<Approval[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("gr_approvals")
    .select("id, body, amount, status, note, created_by_name, created_at, part_id, labour_id")
    .eq("job_id", job)
    .order("created_at")
    .order("id")
    .limit(100);
  if (error) throw error;
  return data.map((r) => ({
    id: r.id, body: r.body, amount: Number(r.amount), status: r.status as ApprovalStatus, note: r.note, byName: r.created_by_name,
    createdAt: r.created_at, partId: r.part_id, labourId: r.labour_id,
  }));
}

export async function logApproval(input: { job: string; body: string; amount: number; approved: boolean; note: string; clientRef: string }): Promise<Result> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("gr_log_approval", {
    p_job: input.job, p_body: input.body, p_amount: input.amount, p_approved: input.approved, p_note: input.note, p_client_ref: input.clientRef,
  });
  return error ? refused(error) : { ok: true, data: undefined };
}

/**
 * Ties agreed work to a line of its job, or first makes a labour line of it. The line carries the approval's own id
 * as its reference, so pressing again after a lost answer finds that line instead of charging twice. Only when that
 * line was taken off the job again is a fresh one made, under `clientRef`.
 */
export async function putApprovalOnJob(input: { job: string; id: string; line: string; clientRef: string }): Promise<Result> {
  const supabase = await createClient();
  let target: { p_part?: string; p_labour?: string };
  if (input.line === "new") {
    const { data: row, error } = await supabase.from("gr_approvals").select("body, amount, status").eq("id", input.id).eq("job_id", input.job).maybeSingle();
    if (error) return refused(error);
    if (!row) return { ok: false, error: "approval_not_found" };
    if (row.status !== "approved") return { ok: false, error: "not_approved" };
    const before = await supabase.from("gr_job_labour").select("reversed_at").eq("job_id", input.job).eq("client_ref", input.id).maybeSingle();
    if (before.error) return refused(before.error);
    const made = await addLabour({ job: input.job, description: row.body, amount: Number(row.amount), clientRef: before.data?.reversed_at ? input.clientRef : input.id });
    if (!made.ok) return made;
    target = { p_labour: made.data };
  } else {
    const [kind, id] = input.line.split(":");
    target = kind === "part" ? { p_part: id } : { p_labour: id };
  }
  const { error } = await supabase.rpc("gr_link_approval", { p_approval: input.id, ...target });
  return error ? refused(error) : { ok: true, data: undefined };
}

/** Owner or manager (checked by the database). The entry stays on the card, marked cancelled. */
export async function cancelApproval(id: string): Promise<Result> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("gr_cancel_approval", { p_approval: id });
  return error ? refused(error) : { ok: true, data: undefined };
}

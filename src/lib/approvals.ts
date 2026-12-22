/** What a customer said about extra work on a job, as the job card and the invoice show it. */
export type ApprovalStatus = "pending" | "approved" | "declined" | "expired" | "cancelled";

export type Approval = {
  id: string;
  body: string;
  amount: number;
  status: ApprovalStatus;
  note: string | null;
  byName: string | null;
  createdAt: string;
  partId: string | null;
  labourId: string | null;
};

type Lines = { parts: readonly { id: string }[]; labour: readonly { id: string }[] };

/** On the job only while its line is: a line taken off again leaves the agreed work open. */
export function isOnJob(a: Pick<Approval, "partId" | "labourId">, lines: Lines): boolean {
  return lines.parts.some((p) => p.id === a.partId) || lines.labour.some((l) => l.id === a.labourId);
}

/** The lines an approval can still be tied to: each line answers for one approval at most. */
export function freeLines<P extends { id: string }, L extends { id: string }>(
  approvals: readonly Approval[],
  lines: { parts: readonly P[]; labour: readonly L[] },
): { parts: P[]; labour: L[] } {
  const live = approvals.filter((a) => a.status !== "cancelled");
  const taken = new Set(live.flatMap((a) => [a.partId, a.labourId]).filter(Boolean));
  return { parts: lines.parts.filter((p) => !taken.has(p.id)), labour: lines.labour.filter((l) => !taken.has(l.id)) };
}

/** For the customer's paper: only what they said yes to, oldest first. */
export const agreed = (approvals: readonly Approval[]): Approval[] => approvals.filter((a) => a.status === "approved");

import "server-only";
import { accountLines, type AccountLine } from "@/lib/account";
import { readByIds, readPages } from "@/lib/read-pages";
import { createClient } from "@/lib/supabase/server";

/** Every car handed over to this customer and every payment for it, oldest first. */
export async function getAccount(customerId: string): Promise<AccountLine[]> {
  const supabase = await createClient();
  const { rows: jobs } = await readPages(
    (from, to) =>
      supabase
        .from("gr_job_cards")
        .select("id, job_no, total, delivered_at, gr_vehicles(plate, make, model)")
        .eq("customer_id", customerId)
        .eq("status", "delivered")
        .not("delivered_at", "is", null)
        .order("delivered_at")
        .order("id")
        .range(from, to),
    20_000,
  );
  const payments = await readByIds(jobs.map((j) => j.id), (ids, from, to) =>
    supabase.from("gr_job_payments").select("id, job_id, amount, method, created_at").in("job_id", ids).order("created_at").order("id").range(from, to),
  );
  return accountLines(
    jobs.map((j) => ({
      id: j.id, jobNo: j.job_no, total: Number(j.total), deliveredAt: j.delivered_at!, plate: j.gr_vehicles?.plate ?? "",
      car: [j.gr_vehicles?.make, j.gr_vehicles?.model].filter(Boolean).join(" "),
    })),
    payments.map((p) => ({ id: p.id, jobId: p.job_id, amount: Number(p.amount), method: p.method, at: p.created_at })),
  );
}

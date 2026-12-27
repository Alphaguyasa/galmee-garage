import "server-only";
import { isLocale, type Locale } from "@/i18n/config";
import { garageErrorKey } from "@/lib/garage-errors";
import { createClient } from "@/lib/supabase/server";
import { jobInvoice } from "@/server/job-invoice";
import { getJob, getJobLines, type Result } from "./garage";
import { getSession } from "./session";

export type InvoiceChat = { lang: Locale; sends: number };

/** The customer's Telegram for this job; null when he has not connected it, or the database does not know this yet. */
export async function getInvoiceChat(job: string): Promise<InvoiceChat | null> {
  const supabase = await createClient();
  // read-ok: this is only about an extra button; the invoice itself is there without it.
  const { data } = await supabase.rpc("gr_invoice_chat" as never, { p_job: job } as never);
  const chat = data as { lang?: unknown; sends?: unknown } | null;
  return chat && isLocale(chat.lang) ? { lang: chat.lang, sends: Number(chat.sends) || 0 } : null;
}

/**
 * Sends the invoice to the customer's Telegram, in the language of his chat. The text is made here from the stored job, never
 * taken from the browser; the database checks the garage, the number and the limit again. `auto`: at the handover, once.
 */
export async function sendInvoiceTelegram(id: string, auto: boolean): Promise<Result> {
  const chat = await getInvoiceChat(id);
  if (!chat) return { ok: false, error: "customer_not_linked" };
  const [job, lines, { tenant }] = await Promise.all([getJob(id), getJobLines(id, chat.lang), getSession()]);
  if (!job) return { ok: false, error: "job_not_found" };
  const { message } = await jobInvoice(job, lines, tenant.name, chat.lang);
  const supabase = await createClient();
  const { error } = await supabase.rpc("gr_queue_invoice" as never, { p_job: id, p_body: message, p_auto: auto } as never);
  return error ? { ok: false, error: garageErrorKey(error.message) } : { ok: true, data: undefined };
}

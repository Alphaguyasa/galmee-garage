import { getTranslations } from "next-intl/server";
import { sendInvoiceAction } from "@/actions/invoice";
import { ActionForm } from "@/components/garage/action-form";
import { getInvoiceChat } from "@/server/dal/invoice-telegram";

const LIMIT = 3;

/** Under the invoice of a customer who connected Telegram: how often it went there, and one tap to send it again. */
export async function InvoiceTelegram({ job }: { job: string }) {
  const [chat, t] = await Promise.all([getInvoiceChat(job), getTranslations("invoiceTelegram")]);
  if (!chat) return null;
  return (
    <section aria-labelledby="invoice-telegram-title" className="grid gap-2 border-t border-border pt-4 print:hidden">
      <h2 id="invoice-telegram-title" className="text-base font-semibold">
        {t("title")}
      </h2>
      <p className="text-sm text-muted-foreground">{chat.sends === 0 ? t("hint") : chat.sends >= LIMIT ? t("limit") : t("sent", { count: chat.sends })}</p>
      {chat.sends < LIMIT ? (
        <ActionForm action={sendInvoiceAction} submitLabel={t(chat.sends === 0 ? "send" : "again")} doneLabel={t("done")} variant="outline">
          <input type="hidden" name="job" value={job} />
        </ActionForm>
      ) : null}
    </section>
  );
}

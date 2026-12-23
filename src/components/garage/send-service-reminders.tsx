"use client";

import { useActionState } from "react";
import { useTranslations } from "next-intl";
import { Send } from "lucide-react";
import { sendServiceRemindersAction } from "@/actions/garage";
import { Button } from "@/components/ui/button";
import { steady } from "@/lib/galmee/steady";

export function SendServiceReminders() {
  const t = useTranslations("service");
  const tErr = useTranslations("errors");
  const [state, action, pending] = useActionState(steady(sendServiceRemindersAction), undefined);
  return (
    <form action={action} className="grid gap-2">
      <Button type="submit" size="lg" disabled={pending} aria-busy={pending} className="h-auto min-h-12 py-3 whitespace-normal">
        <Send aria-hidden />
        {t("send")}
      </Button>
      <div aria-live="polite">
        {state?.error ? (
          <p role="alert" className="text-sm text-destructive">
            {tErr(state.error)}
          </p>
        ) : state?.done ? (
          <p className="text-sm font-semibold">{t("sent", { count: state.count ?? 0 })}</p>
        ) : null}
      </div>
    </form>
  );
}

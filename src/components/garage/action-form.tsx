"use client";

import { startTransition, useActionState, useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import type { ActionState } from "@/actions/garage";
import { Button } from "@/components/ui/button";
import { steady } from "@/lib/galmee/steady";

/** Form bound to a server action: shows the translated error and a success note. */
export function ActionForm({
  action,
  submitLabel,
  doneLabel,
  variant = "default",
  className,
  children,
}: {
  action: (prev: ActionState, formData: FormData) => Promise<ActionState>;
  submitLabel: string;
  doneLabel?: string;
  variant?: "default" | "outline" | "destructive";
  className?: string;
  children?: React.ReactNode;
}) {
  const t = useTranslations("errors");
  const [state, formAction, pending] = useActionState(steady(action), undefined);
  const form = useRef<HTMLFormElement>(null);
  // Made here, not in the page: a page kept on the phone would send the same reference for a second, different entry.
  const [clientRef, setClientRef] = useState(() => crypto.randomUUID());
  const [seen, setSeen] = useState(state);
  if (state !== seen) {
    setSeen(state);
    if (state?.done) setClientRef(crypto.randomUUID());
  }
  useEffect(() => {
    if (state?.done) form.current?.reset();
  }, [state]);

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    // Not `action={...}`: React would empty the form after a refused save (a part out of stock, a wrong phone).
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    data.set("clientRef", clientRef);
    startTransition(() => formAction(data));
  }
  return (
    <form ref={form} onSubmit={onSubmit} className={className ?? "grid gap-3"}>
      {children}
      {state?.error ? (
        <p role="alert" className="text-sm text-destructive">
          {t(state.error, { who: state.who ?? "" })}
        </p>
      ) : null}
      {state?.done && doneLabel ? (
        <p role="status" className="text-sm text-muted-foreground">
          {doneLabel}
        </p>
      ) : null}
      <Button type="submit" size="lg" variant={variant} disabled={pending} aria-busy={pending}>
        {submitLabel}
      </Button>
    </form>
  );
}

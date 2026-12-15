"use client";

import { useId, useRef } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { matchLabour, type CommonLabour } from "@/lib/common-labour";

/**
 * Description and amount of a labour line. The garage's usual lines are offered as the
 * description is typed; picking one fills the amount charged last time if the amount is
 * still empty (it can always be changed).
 */
export function LabourFields({
  descriptionLabel,
  amountLabel,
  suggestions,
}: {
  descriptionLabel: string;
  amountLabel: string;
  suggestions: readonly CommonLabour[];
}) {
  const listId = useId();
  const amountRef = useRef<HTMLInputElement>(null);

  function onDescription(value: string) {
    const match = matchLabour(value, suggestions);
    const amount = amountRef.current;
    if (match && amount && amount.value.trim() === "") amount.value = String(match.amount);
  }

  return (
    <>
      <div className="grid gap-2">
        <Label htmlFor="description">{descriptionLabel}</Label>
        <Input
          id="description"
          name="description"
          required
          maxLength={200}
          autoComplete="off"
          list={suggestions.length > 0 ? listId : undefined}
          onChange={(e) => onDescription(e.target.value)}
        />
        {suggestions.length > 0 ? (
          <datalist id={listId}>
            {suggestions.map((s) => (
              <option key={s.description} value={s.description} />
            ))}
          </datalist>
        ) : null}
      </div>
      <div className="grid gap-2">
        <Label htmlFor="amount">{amountLabel}</Label>
        <Input ref={amountRef} id="amount" name="amount" inputMode="decimal" required />
      </div>
    </>
  );
}

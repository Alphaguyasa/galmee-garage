"use client";

import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { selectClass } from "@/components/garage/fields";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PICK_ROWS, searchParts, type PickPart } from "@/lib/part-search";

/** Short lists are quicker to scroll than to search. */
const SEARCH_FROM = 15;

/** The part to put on the job. A long parts list is narrowed by typing a few words of the name or the code. */
export function PartPicker({ parts }: { parts: readonly PickPart[] }) {
  const t = useTranslations("job");
  const [typed, setTyped] = useState("");
  const select = useRef<HTMLSelectElement>(null);
  // The next part starts with an empty search; the last words would hide everything else.
  useEffect(() => {
    const form = select.current?.form;
    const empty = () => setTyped("");
    form?.addEventListener("reset", empty);
    return () => form?.removeEventListener("reset", empty);
  }, []);
  const found = searchParts(parts, typed);
  const shown = found.slice(0, PICK_ROWS);
  return (
    <>
      {parts.length >= SEARCH_FROM ? (
        <div className="grid gap-2">
          <Label htmlFor="part-search">{t("partSearch")}</Label>
          <Input
            id="part-search"
            type="search"
            value={typed}
            onChange={(e) => setTyped(e.target.value)}
            // Enter moves on to the part instead of sending the form with whatever part is on top.
            onKeyDown={(e) => {
              if (e.key !== "Enter") return;
              e.preventDefault();
              select.current?.focus();
            }}
            autoComplete="off"
            enterKeyHint="next"
          />
        </div>
      ) : null}
      <div className="grid gap-2">
        <Label htmlFor="item">{t("part")}</Label>
        <select ref={select} id="item" name="item" required className={selectClass}>
          {shown.map((p) => (
            <option key={p.id} value={p.id}>
              {t("partOption", { name: p.name, onHand: p.onHand })}
            </option>
          ))}
        </select>
        {parts.length >= SEARCH_FROM ? (
          <p role="status" className="text-sm text-muted-foreground">
            {found.length === 0 ? t("partNone") : found.length > shown.length ? t("partMore", { shown: shown.length, count: found.length }) : t("partFound", { count: found.length })}
          </p>
        ) : null}
      </div>
    </>
  );
}

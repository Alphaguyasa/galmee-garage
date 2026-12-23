"use client";

import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { CheckCircle2, Search } from "lucide-react";
import { savePartsCountAction } from "@/actions/part";
import { StatusBadge } from "@/components/galmee/status-badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { Locale } from "@/i18n/config";
import { typedNumber } from "@/lib/galmee/typed-number";
import { formatBirr } from "@/lib/money";
import { searchParts } from "@/lib/part-search";
import { isCounted, loadDraft, storeDraft, summarizeCount, type CountItem, type Draft } from "@/lib/shelf-count";

const SHOWN = 8;
type Notice = { tone: "ok" | "bad"; text: string };

/**
 * The count is blind: what the book says is shown only in the differences at the end, so nobody
 * copies the number instead of counting. Nothing changes in the stock until "Save".
 */
export function PartsCount({ items, tenantId }: { items: CountItem[]; tenantId: string }) {
  const t = useTranslations("partsCount");
  const tItems = useTranslations("partsPage");
  const locale = useLocale() as Locale;
  const router = useRouter();
  const [draft, setDraft] = useState<Draft>({});
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState<CountItem | null>(null);
  const [typed, setTyped] = useState("");
  const [notice, setNotice] = useState<Notice | null>(null);
  const [showLeft, setShowLeft] = useState(false);
  const [pending, startTransition] = useTransition();
  const searchRef = useRef<HTMLInputElement>(null);
  const firstRef = useRef<HTMLInputElement>(null);

  // The saved draft exists only in the browser, so it is read after the first paint.
  useEffect(() => {
    const id = requestAnimationFrame(() => setDraft(loadDraft(tenantId)));
    return () => cancelAnimationFrame(id);
  }, [tenantId]);

  const summary = useMemo(() => summarizeCount(items, draft), [items, draft]);
  const left = useMemo(() => items.filter((i) => !isCounted(i, draft)), [items, draft]);
  const byId = new Map(items.map((i) => [i.id, i]));
  // The order must not give away what is in stock, so every part searches as equally present.
  const matches = query.trim()
    ? searchParts(items.map((i) => ({ id: i.id, name: i.name, sku: i.names[0] || null, onHand: 1 })), query).map((p) => byId.get(p.id)!)
    : [];

  function update(next: Draft) {
    setDraft(next);
    storeDraft(tenantId, next);
  }

  function choose(item: CountItem) {
    setOpen(item);
    setQuery("");
    setNotice(null);
    setTyped(isCounted(item, draft) ? String(draft[item.id].found) : "");
    requestAnimationFrame(() => {
      firstRef.current?.focus();
      firstRef.current?.scrollIntoView({ block: "center" });
    });
  }

  function record(e: React.FormEvent) {
    e.preventDefault();
    if (!open) return;
    const found = typedNumber(typed, 3);
    if (found === null || found > 1_000_000) return setNotice({ tone: "bad", text: t("errorQty") });
    update({ ...draft, [open.id]: { itemId: open.id, book: open.batches[0].qty, found } });
    setNotice({ tone: "ok", text: t("counted", { name: open.name }) });
    setOpen(null);
    requestAnimationFrame(() => searchRef.current?.focus());
  }

  function save() {
    setNotice(null);
    const lines = summary.differences.map((d) => ({ item: d.item.id, expected: d.batch.qty, counted: d.found }));
    startTransition(async () => {
      const result = await savePartsCountAction({ lines }).catch(() => ({ error: "generic", saved: [] as string[] }) as const);
      // A saved batch now says what was counted; anything refused stays as it is, to be counted again.
      const next = { ...draft };
      for (const id of result.saved) if (next[id]) next[id] = { ...next[id], book: next[id].found };
      const count = result.saved.length;
      if (!result.error) setNotice({ tone: "ok", text: t("saved", { count }) });
      else {
        const text =
          result.error === "not_allowed"
            ? tItems("addManagerOnly")
            : t(result.error === "stock_moved" ? "someChanged" : "errorSave", { count });
        setNotice({ tone: "bad", text });
      }
      storeDraft(tenantId, next);
      // Together with the fresh stock, so a saved batch never flashes as "count again".
      startTransition(() => {
        setDraft(next);
        router.refresh();
      });
    });
  }

  return (
    <div className="grid gap-5">
      <p className="num font-semibold" data-progress>
        {t("progress", { done: summary.countedItems, total: items.length })}
      </p>

      <section className="grid gap-2" aria-label={t("searchLabel")}>
        <form
          role="search"
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (matches.length === 1) choose(matches[0]);
          }}
        >
          <Label htmlFor="count-search" className="sr-only">
            {t("searchLabel")}
          </Label>
          <Input
            id="count-search"
            ref={searchRef}
            type="search"
            value={query}
            maxLength={80}
            autoComplete="off"
            spellCheck={false}
            placeholder={tItems("searchPlaceholder")}
            className="h-12 bg-card text-base"
            onChange={(e) => {
              setQuery(e.target.value);
              setNotice(null);
            }}
          />
          <Button type="submit" variant="outline" size="lg" className="shrink-0" aria-label={tItems("search")}>
            <Search className="size-5" aria-hidden />
          </Button>
        </form>
        {query.trim() ? (
          matches.length === 0 ? (
            <p className="text-sm text-muted-foreground">{t("noMatch")}</p>
          ) : (
            <ItemButtons items={matches.slice(0, SHOWN)} draft={draft} done={t("doneBadge")} onChoose={choose} />
          )
        ) : null}
      </section>

      <p
        role="status"
        className={
          notice ? (notice.tone === "ok" ? "text-sm font-semibold text-money-in" : "text-sm font-semibold text-owed") : "sr-only"
        }
      >
        {notice?.text ?? ""}
      </p>

      {open ? (
        <form onSubmit={record} className="grid gap-4 rounded-md border bg-card p-3" aria-labelledby="count-item">
          <h2 id="count-item" className="text-lg font-bold break-words">
            {open.name}
          </h2>
          {open.names[0] ? <p className="num text-sm text-muted-foreground">{open.names[0]}</p> : null}
          <div className="grid gap-1.5">
            <Label htmlFor="count-qty">{t("onShelf")}</Label>
            <div className="flex items-center gap-2">
              <Input
                id="count-qty"
                ref={firstRef}
                className="num h-12 max-w-40 text-base"
                inputMode="decimal"
                autoComplete="off"
                maxLength={11}
                value={typed}
                onChange={(e) => {
                  setTyped(e.target.value);
                  setNotice(null);
                }}
              />
              <span className="text-sm text-muted-foreground">{open.unit}</span>
            </div>
          </div>
          <p className="text-sm text-muted-foreground">{t("zeroHint")}</p>
          <div className="flex flex-wrap gap-2">
            <Button type="submit" size="lg">
              {t("record")}
            </Button>
            <Button type="button" size="lg" variant="ghost" onClick={() => setOpen(null)}>
              {t("cancel")}
            </Button>
          </div>
        </form>
      ) : null}

      {summary.stale.length > 0 ? (
        <section className="grid gap-2" aria-labelledby="count-again">
          <h2 id="count-again" className="text-lg font-bold">
            {t("againTitle")}
          </h2>
          <p className="text-sm text-muted-foreground">{t("againHint")}</p>
          <ItemButtons
            items={[...new Map(summary.stale.map((s) => [s.item.id, s.item])).values()]}
            draft={draft}
            done={t("doneBadge")}
            onChoose={choose}
          />
        </section>
      ) : null}

      {summary.countedItems > 0 ? (
        <section className="grid gap-3" aria-labelledby="count-differences">
          <h2 id="count-differences" className="text-lg font-bold">
            {t("differences")}
          </h2>
          {summary.differences.length === 0 ? (
            <p className="text-muted-foreground">{t("noDifferences")}</p>
          ) : (
            <>
              <dl className="grid grid-cols-2 gap-3">
                <div className="grid content-start gap-1 rounded-md border bg-card p-3">
                  <dt className="text-sm">{t("short")}</dt>
                  <dd className="num text-lg font-bold [overflow-wrap:anywhere] text-owed">{formatBirr(summary.shortValue, locale)}</dd>
                </div>
                <div className="grid content-start gap-1 rounded-md border bg-card p-3">
                  <dt className="text-sm">{t("over")}</dt>
                  <dd className="num text-lg font-bold [overflow-wrap:anywhere]">{formatBirr(summary.overValue, locale)}</dd>
                </div>
              </dl>
              <ul className="divide-y rounded-md border bg-card">
                {summary.differences.map((d) => (
                  <li key={d.batch.id}>
                    <button
                      type="button"
                      onClick={() => choose(d.item)}
                      className="flex w-full items-start gap-3 p-3 text-left hover:bg-band focus-visible:bg-band focus-visible:outline-none"
                    >
                      <span className="grid min-w-0 flex-1 gap-0.5">
                        <span className="font-semibold break-words">{d.item.name}</span>
                        <span className="num text-sm">{t("bookShelf", { book: d.batch.qty, found: d.found })}</span>
                      </span>
                      <span className="grid shrink-0 justify-items-end gap-0.5">
                        <span className={`num font-semibold ${d.diff < 0 ? "text-owed" : ""}`}>
                          {d.diff > 0 ? "+" : "−"}
                          {Math.abs(d.diff)}
                        </span>
                        <span className="num text-sm text-muted-foreground">{formatBirr(Math.abs(d.value), locale)}</span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </>
          )}
          {summary.differences.length > 0 ? (
            <Button type="button" size="lg" className="h-auto min-h-12 w-full whitespace-normal" disabled={pending} aria-busy={pending} onClick={save}>
              {t("save", { count: summary.differences.length })}
            </Button>
          ) : (
            <Button type="button" size="lg" variant="outline" onClick={() => update({})}>
              {t("finish")}
            </Button>
          )}
        </section>
      ) : null}

      {left.length > 0 ? (
        <section className="grid gap-2">
          <Button type="button" variant="outline" aria-expanded={showLeft} className="justify-self-start" onClick={() => setShowLeft((v) => !v)}>
            {t("left", { count: left.length })}
          </Button>
          {showLeft ? <ItemButtons items={left} draft={draft} done={t("doneBadge")} onChoose={choose} /> : null}
        </section>
      ) : null}
    </div>
  );
}

function ItemButtons({
  items,
  draft,
  done,
  onChoose,
}: {
  items: CountItem[];
  draft: Draft;
  done: string;
  onChoose: (item: CountItem) => void;
}) {
  return (
    <ul className="divide-y rounded-md border bg-card">
      {items.map((i) => (
        <li key={i.id} className="[contain-intrinsic-size:auto_3rem] [content-visibility:auto]">
          <button
            type="button"
            onClick={() => onChoose(i)}
            className="flex min-h-12 w-full items-center justify-between gap-3 px-3 py-2 text-left hover:bg-band focus-visible:bg-band focus-visible:outline-none"
          >
            <span className="min-w-0 break-words">{i.name}</span>
            {isCounted(i, draft) ? (
              <StatusBadge tone="ok" icon={CheckCircle2}>
                {done}
              </StatusBadge>
            ) : null}
          </button>
        </li>
      ))}
    </ul>
  );
}

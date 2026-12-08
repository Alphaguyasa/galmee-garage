import { useTranslations } from "next-intl";
import { CalendarCheck, CalendarClock, CircleAlert, Hourglass } from "lucide-react";
import { cn } from "@/lib/utils";

const ICON = { due: CircleAlert, soon: CalendarClock, ok: CalendarCheck, unknown: Hourglass } as const;

/** Due / due soon / not yet / waiting for a first job: an icon and a word, never colour alone. */
export function ServiceStateTag({ state }: { state: "due" | "soon" | "ok" | "unknown" }) {
  const t = useTranslations("service");
  const Icon = ICON[state];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-sm px-2 py-1 text-[0.8125rem] font-semibold whitespace-nowrap",
        state === "due" ? "bg-destructive/10 text-destructive" : state === "soon" ? "bg-amber-500/15 text-amber-800 dark:text-amber-300" : "bg-muted text-muted-foreground",
      )}
    >
      <Icon className="size-4" aria-hidden />
      {t(state)}
    </span>
  );
}

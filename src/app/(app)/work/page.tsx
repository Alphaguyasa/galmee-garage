import { getLocale, getTranslations } from "next-intl/server";
import Link from "next/link";
import { Banknote, MessageSquareText, Warehouse, Wrench } from "lucide-react";
import { EmptyState } from "@/components/galmee/empty-state";
import { ListSheet } from "@/components/galmee/list-row";
import { JobRow } from "@/components/garage/job-row";
import { SelectField } from "@/components/garage/fields";
import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { cashDayStrings } from "@/lib/galmee/cash-day";
import { STALE_AFTER_DAYS, YARD_ORDER, daysInYard } from "@/lib/yard-board";
import { listBays } from "@/server/dal/bays";
import { listMechanics, listOpenJobs } from "@/server/dal/garage";
import { getSession } from "@/server/dal/session";
import { uuidParam } from "@/server/validation";

export default async function WorkPage({ searchParams }: { searchParams: Promise<{ mechanic?: string }> }) {
  const { mechanic } = await searchParams;
  const selected = uuidParam.safeParse(mechanic).success ? mechanic : undefined;
  const [t, tMsg, tJobs, mechanics, jobs, bays, { profile }, locale] = await Promise.all([getTranslations("work"), getTranslations("phoneReminders"), getTranslations("jobs"), listMechanics(), listOpenJobs(selected), listBays(), getSession(), getLocale()]);

  // Grouped by mechanic so each person sees their own column of work: what needs hands first
  // (yard board order), oldest first, with cars past the yard limit flagged.
  const now = new Date();
  const order = (status: string) => {
    const i = (YARD_ORDER as readonly string[]).indexOf(status);
    return i === -1 ? YARD_ORDER.length : i;
  };
  const sorted = [...jobs].sort((a, b) => order(a.status) - order(b.status) || Date.parse(a.openedAt) - Date.parse(b.openedAt));
  const groups = new Map<string, typeof jobs>();
  for (const job of sorted) {
    const key = job.mechanicName ?? tJobs("noMechanic");
    groups.set(key, [...(groups.get(key) ?? []), job]);
  }

  return (
    <div className="grid grid-cols-1 gap-4">
      <h1 className="text-[1.5625rem] leading-tight font-bold">{t("title")}</h1>
      {/* Owner and manager find it under Reports. */}
      {profile.role === "staff" ? (
        <Link href="/cash" className={cn(buttonVariants({ variant: "outline", size: "lg" }), "bg-card md:max-w-sm")}>
          <Banknote aria-hidden />
          {cashDayStrings(locale).linkMine}
        </Link>
      ) : null}
      {jobs.length > 0 ? (
        <Link href="/messages" className={cn(buttonVariants({ variant: "outline", size: "lg" }), "bg-card md:max-w-sm")}>
          <MessageSquareText aria-hidden />
          {tMsg("link")}
        </Link>
      ) : null}
      {bays.length > 0 ? (
        <Link href="/bays" className={cn(buttonVariants({ variant: "outline", size: "lg" }), "bg-card md:max-w-sm")}>
          <Warehouse aria-hidden />
          {t("baysToday", { count: bays.length })}
        </Link>
      ) : null}
      <form action="/work" className="flex items-end gap-2">
        <div className="min-w-0 flex-1">
          <SelectField
            name="mechanic"
            label={t("filter")}
            defaultValue={selected ?? ""}
            options={[{ value: "", label: t("all") }, ...mechanics.map((m) => ({ value: m.id, label: m.name }))]}
          />
        </div>
        <Button type="submit" size="lg">{t("apply")}</Button>
      </form>
      {jobs.length === 0 ? (
        <EmptyState icon={Wrench} message={t("empty")} />
      ) : (
        [...groups.entries()].map(([name, group]) => (
          <section key={name} className="grid gap-1">
            <h2 className="text-lg font-semibold">{t("group", { name, count: group.length })}</h2>
            <ListSheet>
              {group.map((job) => {
                const days = daysInYard(job.openedAt, now);
                return <JobRow key={job.id} job={job} staleDays={days > STALE_AFTER_DAYS ? days : undefined} />;
              })}
            </ListSheet>
          </section>
        ))
      )}
    </div>
  );
}

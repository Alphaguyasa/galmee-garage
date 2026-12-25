import Link from "next/link";
import { redirect } from "next/navigation";
import { MessageSquareText, Phone } from "lucide-react";
import { getLocale, getTranslations } from "next-intl/server";
import { Plate } from "@/components/garage/plate";
import { buttonVariants } from "@/components/ui/button";
import type { Locale } from "@/i18n/config";
import { formatEthiopianDate } from "@/lib/ethiopian-date";
import { addisDay } from "@/lib/galmee/eth-calendar";
import { formatBirr } from "@/lib/money";
import { smsHref } from "@/lib/payment-reminder";
import { cn } from "@/lib/utils";
import { listQuietCars } from "@/server/dal/quiet-cars";
import { getSession } from "@/server/dal/session";

/** Owner/manager: cars that used to come and stopped, with the owner to call or write to. */
export default async function QuietCarsPage() {
  const { profile, tenant } = await getSession();
  if (profile.role === "staff") redirect("/");
  const [{ cars, total }, t, locale] = await Promise.all([listQuietCars(), getTranslations("quiet"), getLocale() as Promise<Locale>]);
  return (
    <div className="grid grid-cols-1 gap-4 md:max-w-xl">
      <h1 className="text-[1.5625rem] leading-tight font-bold">{t("title")}</h1>
      <p className="text-sm text-muted-foreground">{t("hint")}</p>
      {cars.length === 0 ? <p>{t("none")}</p> : <p className="font-semibold">{total > cars.length ? t("countShown", { total, shown: cars.length }) : t("count", { count: total })}</p>}
      <ul className="grid gap-3">
        {cars.map((c) => (
          <li key={c.vehicleId} className="grid gap-2 rounded-md border bg-card p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Link href={`/vehicles/${c.vehicleId}`} prefetch={false}>
                <Plate plate={c.plate} />
                <span className="sr-only">, {t("open")}</span>
              </Link>
              <span className="num font-semibold">{formatBirr(c.spent, locale)}</span>
            </div>
            <p className="break-words">{[c.customerName, c.name].filter(Boolean).join(" · ")}</p>
            <p className="text-sm text-muted-foreground">
              {t("last", { date: formatEthiopianDate(addisDay(new Date(c.lastDay)), locale, { withEra: false }), days: c.daysAgo })}{" "}
              {c.usualDays === null ? t("visits", { count: c.visits }) : t("usual", { count: c.visits, days: c.usualDays })}
            </p>
            {c.phone ? (
              <div className="grid grid-cols-[repeat(auto-fit,minmax(8.5rem,1fr))] gap-2">
                <a href={`tel:${c.phone}`} className={cn(buttonVariants({ variant: "outline", size: "lg" }), "h-auto min-h-12 whitespace-normal")}>
                  <Phone aria-hidden />
                  {t("call")}
                  <span className="sr-only">, {c.plate}</span>
                </a>
                <a
                  href={smsHref(c.phone, t("sms", { garage: tenant.name, name: c.customerName ?? "", plate: c.plate }))}
                  className={cn(buttonVariants({ variant: "outline", size: "lg" }), "h-auto min-h-12 whitespace-normal")}
                >
                  <MessageSquareText aria-hidden />
                  {t("write")}
                  <span className="sr-only">, {c.plate}</span>
                </a>
              </div>
            ) : (
              <p className="text-sm">{t("noPhone")}</p>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

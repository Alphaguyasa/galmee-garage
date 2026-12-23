import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { PhotoThumb } from "@/components/garage/photo-thumb";
import type { Locale } from "@/i18n/config";
import { formatEthiopianDate } from "@/lib/ethiopian-date";
import { addisDay } from "@/lib/galmee/eth-calendar";
import { byStage } from "@/lib/job-photos";
import type { lastVisitPhotos } from "@/server/dal/photos";

/** What the car looked like on its last visit, folded away under today's photos. */
export async function EarlierPhotos({ visit, locale }: { visit: NonNullable<Awaited<ReturnType<typeof lastVisitPhotos>>>; locale: Locale }) {
  const t = await getTranslations("photos");
  const date = formatEthiopianDate(addisDay(new Date(visit.job.openedAt)), locale, { withEra: false });
  return (
    <details className="rounded-md border bg-card p-3 md:max-w-xl">
      <summary className="flex min-h-10 cursor-pointer items-center font-semibold">{t("lastVisit", { date, count: visit.total })}</summary>
      <p className="pb-3 text-sm text-muted-foreground">{t("lastVisitHint")}</p>
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {byStage(visit.photos).flatMap((g) =>
          g.photos.map((p, i) => {
            const name = t("photoName", { stage: t(g.stage), no: i + 1 });
            return (
              <li key={p.id} className="grid content-start gap-1 text-sm">
                <PhotoThumb url={p.url} alt={p.note ? `${name}: ${p.note}` : name} noLink={t("noLink")} />
                <span className="font-medium">{t(g.stage)}</span>
                {p.note ? <span className="break-words">{p.note}</span> : null}
              </li>
            );
          }),
        )}
      </ul>
      <Link href={`/jobs/${visit.job.id}`} className="mt-2 inline-flex min-h-11 items-center underline underline-offset-4">
        {t("openVisit", { no: visit.job.jobNo })}
      </Link>
    </details>
  );
}

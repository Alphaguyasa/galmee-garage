"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { ImageOff } from "lucide-react";
import { deletePhotoAction } from "@/actions/photos";
import { ActionForm } from "@/components/garage/action-form";
import { selectClass } from "@/components/garage/fields";
import { PhotoCapture, PhotosWaiting, usePhotoJobs } from "@/components/galmee/photo-capture";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { Locale } from "@/i18n/config";
import { formatEthiopianDate } from "@/lib/ethiopian-date";
import { addisDay } from "@/lib/galmee/eth-calendar";
import { photoPath } from "@/lib/galmee/photo-queue";
import { byStage, MAX_JOB_PHOTOS, PHOTO_STAGES, refusedReason, type JobPhoto, type PhotoStage } from "@/lib/job-photos";
import { getPhotoQueue } from "@/lib/photo-store";

/** Before, during and after photos of the car. A photo is kept on the phone first, so a yard without network loses none. */
export function JobPhotos({
  jobId,
  tenantId,
  photos,
  open,
  canRemove,
  firstStage,
}: {
  jobId: string;
  tenantId: string;
  photos: JobPhoto[];
  open: boolean;
  canRemove: boolean;
  firstStage: PhotoStage;
}) {
  const locale = useLocale() as Locale;
  const t = useTranslations("photos");
  const router = useRouter();
  const [queue] = useState(() => getPhotoQueue(tenantId));
  const [stage, setStage] = useState<PhotoStage>(firstStage);
  const [note, setNote] = useState("");
  const onPhone = usePhotoJobs(queue, jobId);
  const waiting = onPhone.filter((p) => p.state === "pending");
  const refused = onPhone.filter((p) => p.state === "refused");
  const full = photos.length + waiting.length >= MAX_JOB_PHOTOS;

  const send = () =>
    void queue.sendAll().then(
      ({ sent }) => {
        if (sent.length > 0) router.refresh();
      },
      () => {},
    );

  if (!open && photos.length === 0 && onPhone.length === 0) return null;
  return (
    <section className="grid grid-cols-1 gap-3 md:max-w-xl" aria-labelledby="photos-title">
      <h2 id="photos-title" className="text-lg font-semibold">{t("title")}</h2>
      {photos.length === 0 ? <p className="text-sm text-muted-foreground">{t("hint")}</p> : null}
      {byStage(photos).map((g) => (
        <div key={g.stage} className="grid gap-2">
          <h3 className="text-sm font-semibold">{t(g.stage)}</h3>
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {g.photos.map((p, i) => {
              const date = formatEthiopianDate(addisDay(new Date(p.createdAt)), locale, { withEra: false });
              const name = t("photoName", { stage: t(g.stage), no: i + 1 });
              return (
                <li key={p.id} className="grid content-start gap-1 text-sm">
                  {p.url ? (
                    <a href={p.url} target="_blank" rel="noopener noreferrer" className="block overflow-hidden rounded-md border">
                      {/* eslint-disable-next-line @next/next/no-img-element -- private file behind a short-lived link */}
                      <img src={p.url} alt={p.note ? `${name}: ${p.note}` : name} loading="lazy" className="aspect-[4/3] w-full object-cover" />
                    </a>
                  ) : (
                    <p className="flex aspect-[4/3] flex-col items-center justify-center gap-1 rounded-md border bg-muted p-2 text-center text-muted-foreground">
                      <ImageOff className="size-5" aria-hidden />
                      {t("noLink")}
                    </p>
                  )}
                  {p.note ? <span className="break-words">{p.note}</span> : null}
                  <span className="text-muted-foreground">{date}</span>
                  {canRemove ? (
                    <ActionForm action={deletePhotoAction} submitLabel={t("remove")} variant="outline" className="grid gap-1">
                      <input type="hidden" name="job" value={jobId} />
                      <input type="hidden" name="id" value={p.id} />
                    </ActionForm>
                  ) : null}
                </li>
              );
            })}
          </ul>
        </div>
      ))}

      <PhotosWaiting lang={locale} count={waiting.length} />
      {refused.map((p) => (
        <div key={p.id} role="alert" className="grid gap-2 rounded-md border border-destructive/50 p-3 text-sm">
          <p>{t(refusedReason(p.error))}</p>
          <div className="grid grid-cols-2 gap-2">
            <Button
              type="button"
              variant="outline"
              className="h-auto min-h-12 whitespace-normal"
              onClick={() => void queue.retry(p.id).then(send)}
            >
              {t("sendAgain")}
            </Button>
            <Button type="button" variant="outline" className="h-auto min-h-12 whitespace-normal" onClick={() => void queue.remove(p.id)}>
              {t("forget")}
            </Button>
          </div>
        </div>
      ))}

      {open && full ? <p className="text-sm text-muted-foreground">{t("full", { max: MAX_JOB_PHOTOS })}</p> : null}
      {open && !full ? (
        <div className="grid gap-3 rounded-md border bg-card p-4">
          <div className="grid gap-2">
            <Label htmlFor="photo-stage">{t("stage")}</Label>
            <select id="photo-stage" value={stage} onChange={(e) => setStage(e.target.value as PhotoStage)} className={selectClass}>
              {PHOTO_STAGES.map((s) => (
                <option key={s} value={s}>
                  {t(s)}
                </option>
              ))}
            </select>
          </div>
          <div className="grid gap-2">
            <Label htmlFor="photo-note">{t("note")}</Label>
            <Input id="photo-note" value={note} onChange={(e) => setNote(e.target.value)} maxLength={120} placeholder={t("notePlaceholder")} autoComplete="off" />
          </div>
          <PhotoCapture
            lang={locale}
            onPhoto={async (blob) => {
              const id = crypto.randomUUID();
              await queue.add({ id, record: jobId, path: photoPath(tenantId, jobId, id), meta: { stage, note: note.trim() }, blob });
              setNote("");
              send();
            }}
          />
        </div>
      ) : null}
    </section>
  );
}

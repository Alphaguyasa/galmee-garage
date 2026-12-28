import Link from "next/link";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { CalendarClock, ClipboardList, FileSignature, FileText, Printer, RotateCcw, Warehouse } from "lucide-react";
import { getLocale, getTranslations } from "next-intl/server";
import {
  addLabourAction,
  addPartAction,
  reverseLabourAction,
  revokeStatusLinkAction,
  reversePartAction,
  setStatusAction,
  shareStatusLinkAction,
  updateJobAction,
} from "@/actions/garage";
import { promiseAction } from "@/actions/promises";
import { setDiscountAction, takePaymentBackAction } from "@/actions/money-fixes";
import { ActionForm } from "@/components/garage/action-form";
import { ApprovalsSection } from "@/components/garage/approvals-section";
import { DateField, SelectField } from "@/components/garage/fields";
import { StatusTag } from "@/components/garage/job-row";
import { Plate } from "@/components/garage/plate";
import { EarlierPhotos } from "@/components/garage/earlier-photos";
import { JobPhotos } from "@/components/garage/job-photos";
import { JobPaymentForm } from "@/components/garage/job-payment-form";
import { LabourFields } from "@/components/garage/labour-fields";
import { PaperLang } from "@/components/garage/paper-lang";
import { PaymentReminder } from "@/components/garage/payment-reminder";
import { PartPicker } from "@/components/garage/part-picker";
import { CopyFromJob } from "@/components/garage/copy-from-job";
import { RepeatVisit } from "@/components/garage/repeat-visit";
import { StatusLinkShare } from "@/components/garage/status-link-share";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { Locale } from "@/i18n/config";
import { formatEthiopianDate } from "@/lib/ethiopian-date";
import { proformaStrings } from "@/lib/galmee/proforma";
import { formatBirr } from "@/lib/money";
import { PartCost } from "@/components/garage/part-cost";
import { PartMarginNote, PartsMarginSummary } from "@/components/garage/part-margin";
import { findComeback } from "@/lib/comebacks";
import { type ComebackJobDTO, getJob, getJobByNo, getJobLines, lastHandOver, lastVisitLines, listCommonLabour, listJobPayDates, listLikeJobs, listMechanics, listParts, previousReading } from "@/server/dal/garage";
import { promiseState } from "@/lib/promises";
import { saidTime } from "@/lib/galmee/phone-messages";
import { EthDayField } from "@/components/galmee/eth-day-field";
import { getPaperLocale } from "@/lib/paper-locale";
import { getPromise } from "@/server/dal/promises";
import { getJobFixes } from "@/server/dal/money-fixes";
import { listApprovals } from "@/server/dal/approvals";
import { listBays, listJobBookings } from "@/server/dal/bays";
import { clockLabel, minutesOn } from "@/lib/bays";
import { addisDay } from "@/lib/galmee/eth-calendar";
import { lastVisitPhotos, listJobPhotos } from "@/server/dal/photos";
import { getSession } from "@/server/dal/session";
import { agreed, isOnJob } from "@/lib/approvals";
import { repeatLines } from "@/lib/repeat-lines";
import { stageFor } from "@/lib/job-photos";
import { getStatusLinkToken } from "@/server/dal/status-link";
import { uuidParam, type JobStatus } from "@/server/validation";

const NEXT: Record<JobStatus, JobStatus[]> = {
  open: ["in_progress", "waiting_parts", "ready"],
  in_progress: ["waiting_parts", "ready"],
  waiting_parts: ["in_progress", "ready"],
  ready: ["delivered", "in_progress"],
  delivered: [],
  cancelled: [],
};
const STATUS_LABEL: Partial<Record<JobStatus, "markInRepair" | "markWaitingParts" | "markReady" | "deliver">> = {
  in_progress: "markInRepair",
  waiting_parts: "markWaitingParts",
  ready: "markReady",
  delivered: "deliver",
};
/** Origin of this request, so the shared link points at the same site the staff use. */
async function requestOrigin() {
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  return `${proto}://${host}`;
}
const addisToday = () => new Date(Date.now() + 3 * 60 * 60 * 1000).toISOString().slice(0, 10);

export default async function JobPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ like?: string }> }) {
  const [{ id }, query] = await Promise.all([params, searchParams]);
  const like = /^\d{1,9}$/.test(query.like ?? "") ? (query.like as string) : "";
  if (!uuidParam.safeParse(id).success) notFound();
  const locale = (await getLocale()) as Locale;
  // What is sent to the customer is in the customer's language.
  const paper = await getPaperLocale();
  const [job, lines, mechanics, parts, { profile, tenant }, t, tBays, linkToken, tLink, commonLabour, approvals, photos, fixes] = await Promise.all([
    getJob(id),
    getJobLines(id, locale),
    listMechanics(),
    listParts(locale),
    getSession(),
    getTranslations("job"),
    getTranslations("bays"),
    getStatusLinkToken(id),
    getTranslations("statusLink"),
    // Suggestions only; without them the form works as before.
    listCommonLabour().catch(() => []),
    listApprovals(id),
    listJobPhotos(id),
    getJobFixes(id),
  ]);
  if (!job) notFound();
  const open = job.status !== "delivered" && job.status !== "cancelled";
  // The notes below hang on small look-ups that run together; a failing one only hides its note,
  // the job card itself must always open.
  const tSettings = await getTranslations("settings");
  const [previous, earlier, payDates, tBack, tNew, tJobs, tSticker, tWork, origin, tReady, sayReady, sayLink, tApprovals, lastPhotos, lastVisit, tRepeat, likeJobs, model] = await Promise.all([
    job.status === "cancelled" ? Promise.resolve([]) : lastHandOver(job.vehicle.id, job.openedAt).catch(() => []),
    // A reading below the car's last one is usually a typo (or a changed dashboard).
    job.odometerKm != null ? previousReading(job.vehicle.id, job.openedAt).catch(() => null) : Promise.resolve(null),
    job.status === "delivered" && job.balance > 0 ? listJobPayDates([job.id]).catch(() => null) : Promise.resolve(null),
    getTranslations("comeback"),
    getTranslations("newJob"),
    getTranslations("jobs"),
    getTranslations("sticker"),
    getTranslations("worksheet"),
    linkToken ? requestOrigin() : Promise.resolve(""),
    getTranslations("readyMessage"),
    getTranslations({ locale: paper, namespace: "readyMessage" }),
    getTranslations({ locale: paper, namespace: "statusLink" }),
    getTranslations("approvals"),
    open ? lastVisitPhotos(job.vehicle.id, job.openedAt).catch(() => null) : Promise.resolve(null),
    open ? lastVisitLines(job.vehicle.id, job.openedAt, locale).catch(() => null) : Promise.resolve(null),
    getTranslations("repeat"),
    open ? listLikeJobs(job.vehicle).catch(() => []) : Promise.resolve([]),
    // The job the parts and work are to be taken from, picked on the card below.
    open && like && Number(like) !== job.jobNo ? getJobByNo(Number(like)).then(async (j) => (j ? { job: j, lines: await getJobLines(j.id, locale) } : null)) : Promise.resolve(null),
  ]);
  const fromModel = model ? repeatLines(model.lines, lines, parts) : [];
  const again = lastVisit ? repeatLines(lastVisit.lines, lines, parts) : [];
  const comeback = findComeback<ComebackJobDTO>(
    {
      id: job.id, jobNo: job.jobNo, vehicleId: job.vehicle.id, plate: job.vehicle.plate, status: job.status, complaint: job.complaint,
      workDone: job.workDone, openedAt: job.openedAt, deliveredAt: job.deliveredAt, mechanicId: job.mechanicId, mechanicName: job.mechanicName,
    },
    previous,
  );
  const payDate = payDates?.get(job.id) ?? null;
  const payLate = payDate !== null && payDate < addisToday();
  const kmBelowEarlier = earlier && job.odometerKm != null && job.odometerKm < earlier.km ? earlier : null;
  const linkUrl = linkToken ? `${origin}/s/${linkToken}?l=${paper}` : null;
  const linkOpen = job.status !== "cancelled" && !(job.status === "delivered" && !linkToken);
  const canManage = profile.role !== "staff";
  const [bays, bookings] = open ? await Promise.all([listBays(false), listJobBookings(job.id)]) : [[], []];
  const vehicleName = [job.vehicle.make, job.vehicle.model].filter(Boolean).join(" ");
  const nextSteps = NEXT[job.status];
  const notCharged = agreed(approvals).filter((a) => !isOnJob(a, lines));

  const today = addisToday();
  // eslint-disable-next-line react-hooks/purity -- a server component renders once per request; a promise is late from its hour on
  const clockNow = new Date(Date.now() + 3 * 3_600_000).toISOString().slice(11, 16);
  const [{ known: canPromise, promise }, tPromise] = await Promise.all([getPromise(id), getTranslations("promise")]);
  const working = job.status === "open" || job.status === "in_progress" || job.status === "waiting_parts";
  return (
    <div className="grid grid-cols-1 gap-6">
      <header className="grid gap-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          {/* The plate is the visible name; screen readers also hear where it goes (label in name). */}
          <Link href={`/vehicles/${job.vehicle.id}`}>
            <Plate plate={job.vehicle.plate} className="text-xl" />
            <span className="sr-only">, {t("history")}</span>
          </Link>
          <StatusTag status={job.status} />
        </div>
        <h1 className="text-[1.5625rem] leading-tight font-bold text-balance break-words">{job.complaint}</h1>
        <p className="text-sm text-muted-foreground">
          {tJobs("jobNo", { no: job.jobNo })} · {t("openedOn", { date: formatEthiopianDate(addisDay(new Date(job.openedAt)), locale) })}
          {vehicleName ? ` · ${vehicleName}` : ""}
        </p>
        <p>
          <Link href={`/customers/${job.customer.id}`} className="underline underline-offset-4">
            {job.customer.name}
          </Link>
          {job.customer.phone ? (
            <>
              {" · "}
              <a href={`tel:${job.customer.phone}`} className="num underline underline-offset-4">
                {job.customer.phone}
              </a>
            </>
          ) : null}
        </p>
      </header>

      {canPromise && working ? (
        <section className="grid gap-1 md:max-w-xl" aria-label={tPromise("title")}>
          {promise ? (
            <p className={promiseState(promise, today, clockNow) === "late" ? "font-semibold text-urgent" : "font-semibold"}>
              {tPromise(promiseState(promise, today, clockNow) === "late" ? "wasFor" : "for", { date: formatEthiopianDate(promise.on, locale, { withEra: false }), time: promise.time ? saidTime(promise.time, locale) : "" })}
            </p>
          ) : null}
          <details>
            <summary className="inline-flex min-h-11 cursor-pointer items-center font-medium underline underline-offset-4">{tPromise(promise ? "change" : "set")}</summary>
            <ActionForm key={`${promise?.on}${promise?.time}`} action={promiseAction} submitLabel={tPromise("save")} variant="outline" className="grid gap-3 pt-2 md:max-w-sm">
              <input type="hidden" name="job" value={job.id} />
              <EthDayField name="readyOn" label={tPromise("day")} lang={locale} defaultValue={promise && promise.on >= today ? promise.on : today} min={today} today={today} required={false} />
              <div className="grid gap-2">
                <Label htmlFor="readyTime">{tPromise("time")}</Label>
                <Input id="readyTime" name="readyTime" type="time" defaultValue={promise?.time ?? ""} className="num" />
              </div>
            </ActionForm>
          </details>
        </section>
      ) : null}

      {job.vehicle.notes ? <p className="rounded-md border bg-card p-3 text-sm break-words md:max-w-xl">{job.vehicle.notes}</p> : null}

      {kmBelowEarlier ? (
        <p role="note" className="rounded-md border border-warning/50 bg-warning/10 p-3 text-sm md:max-w-xl">
          {t("kmBelowEarlier", { km: (job.odometerKm ?? 0).toLocaleString("en-US"), earlier: kmBelowEarlier.km.toLocaleString("en-US") })}{" "}
          <Link href={`/jobs/${kmBelowEarlier.id}`} className="underline underline-offset-4">
            {tJobs("jobNo", { no: kmBelowEarlier.jobNo })}
          </Link>
        </p>
      ) : null}

      {comeback ? (
        <aside className="flex gap-3 rounded-md border border-warning/50 bg-warning/10 p-3 text-sm md:max-w-xl">
          <RotateCcw aria-hidden className="mt-0.5 size-4 shrink-0" />
          <div className="grid min-w-0 gap-1">
            <p className="font-semibold">{tBack("note", { days: comeback.days })}</p>
            <p className="break-words">
              <Link href={`/jobs/${comeback.previous.id}`} className="underline underline-offset-4">
                {tJobs("jobNo", { no: comeback.previous.jobNo })}
              </Link>
              {comeback.previous.mechanicName ? ` · ${comeback.previous.mechanicName}` : ""}
              {` · ${comeback.previous.workDone || comeback.previous.complaint}`}
            </p>
          </div>
        </aside>
      ) : null}

      <section className="grid grid-cols-2 gap-x-6 gap-y-1 rounded-md border bg-card p-4 md:max-w-sm" aria-label={t("total")}>
        <span className="text-muted-foreground">{t("partsTotal")}</span>
        <span className="num text-right">{formatBirr(job.partsTotal, locale)}</span>
        <span className="text-muted-foreground">{t("labourTotal")}</span>
        <span className="num text-right">{formatBirr(job.labourTotal, locale)}</span>
        {job.discount > 0 ? (
          <>
            <span className="min-w-0 text-muted-foreground">
              {t("discount")}
              {fixes.discountReason ? <span className="block text-sm break-words">{fixes.discountReason}</span> : null}
            </span>
            <span className="num text-right">− {formatBirr(job.discount, locale)}</span>
          </>
        ) : null}
        <span className="font-semibold">{t("total")}</span>
        <span className="num text-right font-semibold">{formatBirr(job.total, locale)}</span>
        <span className="text-muted-foreground">{t("paid")}</span>
        <span className="num text-right">{formatBirr(job.paidTotal, locale)}</span>
        <span className="font-semibold">{t("balance")}</span>
        <span className={`num text-right text-lg font-bold ${job.balance > 0 ? "text-destructive" : ""}`}>{formatBirr(job.balance, locale)}</span>
        {payDate ? (
          <p className={`col-span-2 text-sm ${payLate ? "font-semibold text-urgent" : "text-muted-foreground"}`}>
            {t(payLate ? "payDateLate" : "payDate", { date: formatEthiopianDate(payDate, locale) })}
          </p>
        ) : null}
      </section>

      {open && canManage && job.partsTotal + job.labourTotal > 0 ? (
        <details className="rounded-md border bg-card p-3 md:max-w-sm">
          <summary className="flex min-h-10 cursor-pointer items-center font-semibold">{job.discount > 0 ? t("discountChange") : t("discountGive")}</summary>
          <ActionForm key={job.discount} action={setDiscountAction} submitLabel={t("discountSave")} doneLabel={t("saved")} className="grid gap-3 pt-2">
            <input type="hidden" name="job" value={job.id} />
            <p className="text-sm text-muted-foreground">{t("discountHint")}</p>
            <div className="grid gap-2">
              <Label htmlFor="discount-amount">{t("discountAmount")}</Label>
              <Input id="discount-amount" name="amount" inputMode="decimal" defaultValue={job.discount || ""} autoComplete="off" />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="discount-reason">{t("reason")}</Label>
              <Input id="discount-reason" name="reason" maxLength={200} defaultValue={fixes.discountReason ?? ""} placeholder={t("discountReasonPlaceholder")} autoComplete="off" />
            </div>
          </ActionForm>
        </details>
      ) : null}

      <Link href={`/jobs/${job.id}/invoice`} className={cn(buttonVariants({ variant: "outline", size: "lg" }), "h-auto min-h-12 whitespace-normal md:max-w-sm")}>
        <Printer aria-hidden />
        {t("printInvoice")}
      </Link>

      {job.status === "open" || job.status === "in_progress" || job.status === "waiting_parts" ? (
        <Link href={`/jobs/${job.id}/estimate`} className={cn(buttonVariants({ variant: "outline", size: "lg" }), "h-auto min-h-12 whitespace-normal md:max-w-sm")}>
          <FileSignature aria-hidden />
          {tWork("estimateLink")}
        </Link>
      ) : null}

      <Link href={`/proforma?job=${job.id}`} prefetch={false} className={cn(buttonVariants({ variant: "outline", size: "lg" }), "h-auto min-h-12 whitespace-normal md:max-w-sm")}>
        <FileText aria-hidden />
        {proformaStrings(locale).title}
      </Link>

      {bays.some((b) => b.active) || bookings.length > 0 ? (
        <section className="grid gap-2 rounded-md border bg-card p-4 md:max-w-sm" aria-labelledby="bay-title">
          <h2 id="bay-title" className="text-lg font-semibold">{tBays("jobTitle")}</h2>
          {bookings.length > 0 ? (
            <ul className="grid gap-1">
              {bookings.map((b) => {
                const day = addisDay(new Date(b.startsAt));
                return (
                  <li key={b.id}>
                    <Link href={`/bays?day=${day}`} className="inline-flex min-h-8 items-center underline underline-offset-4">
                      {tBays("jobBooking", {
                        bay: bays.find((x) => x.id === b.bayId)?.name ?? "",
                        date: formatEthiopianDate(day, locale, { withEra: false }),
                        time: clockLabel(minutesOn(day, b.startsAt, b.endsAt).from, locale),
                      })}
                    </Link>
                  </li>
                );
              })}
            </ul>
          ) : null}
          <Link href={`/bays?job=${job.id}#book`} className={buttonVariants({ variant: "outline", size: "lg" })}>
            <Warehouse aria-hidden />
            {tBays("bookForJob")}
          </Link>
        </section>
      ) : null}

      {job.status !== "delivered" && job.status !== "cancelled" ? (
        <Link href={`/jobs/${job.id}/received`} className={cn(buttonVariants({ variant: "outline", size: "lg" }), "h-auto min-h-12 whitespace-normal md:max-w-sm")}>
          <FileSignature aria-hidden />
          {t("receivedLink")}
        </Link>
      ) : null}
      {job.status !== "delivered" ? (
        <Link href={`/jobs/${job.id}/worksheet`} className={cn(buttonVariants({ variant: "outline", size: "lg" }), "h-auto min-h-12 whitespace-normal md:max-w-sm")}>
          <ClipboardList aria-hidden />
          {tWork("link")}
        </Link>
      ) : null}

      {job.status === "ready" || job.status === "delivered" ? (
        <Link href={`/jobs/${job.id}/sticker`} className={cn(buttonVariants({ variant: "outline", size: "lg" }), "h-auto min-h-12 whitespace-normal md:max-w-sm")}>
          <CalendarClock aria-hidden />
          {tSticker("link")}
        </Link>
      ) : null}

      {job.status === "ready" ? (
        <section className="grid gap-2 rounded-md border bg-card p-4 md:max-w-md" aria-labelledby="ready-message-title">
          <h2 id="ready-message-title" className="text-lg font-semibold">{tReady("title")}</h2>
          <p className="text-sm text-muted-foreground">{tReady("hint")}</p>
          <PaperLang lang={paper} />
          <PaymentReminder
            ns="invoiceShare"
            phone={job.customer.phone}
            text={
              job.balance > 0
                ? sayReady("text", { garage: tenant.name, name: job.customer.name, plate: job.vehicle.plate, amount: formatBirr(job.balance, paper) })
                : sayReady("textPaid", { garage: tenant.name, name: job.customer.name, plate: job.vehicle.plate })
            }
          />
        </section>
      ) : null}

      {linkOpen ? (
        <section className="grid gap-3 rounded-md border bg-card p-4 md:max-w-sm" aria-labelledby="status-link-title">
          <h2 id="status-link-title" className="text-lg font-semibold">{tLink("title")}</h2>
          <p className="text-sm text-muted-foreground">{linkUrl ? tLink("onNote") : tLink("offNote")}</p>
          {linkUrl ? (
            <>
              <PaperLang lang={paper} />
              <StatusLinkShare url={linkUrl} shareText={sayLink("shareText", { plate: job.vehicle.plate })} />
              <ActionForm action={revokeStatusLinkAction} submitLabel={tLink("switchOff")} variant="outline">
                <input type="hidden" name="job" value={job.id} />
              </ActionForm>
            </>
          ) : (
            <ActionForm action={shareStatusLinkAction} submitLabel={tLink("create")} variant="outline">
              <input type="hidden" name="job" value={job.id} />
            </ActionForm>
          )}
        </section>
      ) : null}

      <JobPhotos
        jobId={job.id}
        tenantId={tenant.id}
        photos={photos}
        open={open}
        canRemove={canManage && open && job.paidTotal === 0}
        firstStage={stageFor(job.status)}
      />
      {lastPhotos ? <EarlierPhotos visit={lastPhotos} locale={locale} /> : null}

      <ApprovalsSection jobId={job.id} approvals={approvals} lines={lines} open={open} canManage={canManage} locale={locale} />

      {lastVisit && again.length > 0 ? (
        <RepeatVisit
          jobId={job.id}
          sourceId={lastVisit.id}
          title={tRepeat("title", { date: formatEthiopianDate(addisDay(new Date(lastVisit.openedAt)), locale, { withEra: false }) })}
          lines={again}
        />
      ) : null}

      {open ? (
        <div id="copy" className="grid gap-3">
          {model && fromModel.length > 0 ? (
            <RepeatVisit
              key={model.job.id}
              jobId={job.id}
              sourceId={model.job.id}
              title={tRepeat("likeTitle", { no: model.job.jobNo, plate: model.job.vehicle.plate })}
              lines={fromModel}
              startOpen
            />
          ) : null}
          <CopyFromJob jobId={job.id} like={like} suggestions={likeJobs} problem={!like || fromModel.length > 0 ? "none" : model ? "nothing" : "notFound"} />
        </div>
      ) : null}

      <section className="grid gap-2">
        <h2 className="text-lg font-semibold">{t("partsTitle")}</h2>
        {lines.parts.length === 0 ? (
          <p className="text-muted-foreground">{t("noParts")}</p>
        ) : (
          <ul>
            {lines.parts.map((p) => (
              <li key={p.id} className="flex items-start justify-between gap-3 border-b py-2">
                <div className="min-w-0 flex-1">
                  <span className="block font-medium break-words">{p.name}</span>
                  <span className="num text-sm text-muted-foreground">
                    {p.qty} × {formatBirr(p.unitPrice, locale)}
                  </span>
                  {canManage ? <PartMarginNote qty={p.qty} unitPrice={p.unitPrice} unitCost={p.unitCost} locale={locale} /> : null}
                  {canManage ? (
                    <PartCost jobId={job.id} part={p} locked={job.status === "cancelled"} locale={locale} />
                  ) : null}
                </div>
                <span className="flex shrink-0 flex-col items-end gap-1">
                  <span className="num font-medium whitespace-nowrap">{formatBirr(p.lineTotal, locale)}</span>
                  {open ? (
                    <ActionForm action={reversePartAction} submitLabel={t("remove")} variant="outline" className="inline">
                      <input type="hidden" name="job" value={job.id} />
                      <input type="hidden" name="id" value={p.id} />
                    </ActionForm>
                  ) : null}
                </span>
              </li>
            ))}
          </ul>
        )}
        {canManage && lines.parts.length > 0 ? <PartsMarginSummary lines={lines.parts} locale={locale} /> : null}
        {open && parts.length > 0 ? (
          <ActionForm action={addPartAction} submitLabel={t("addPart")} doneLabel={t("saved")}>
            <input type="hidden" name="job" value={job.id} />
            <PartPicker parts={parts.map(({ id: item, name, sku, onHand }) => ({ id: item, name, sku, onHand }))} />
            <div className="grid grid-cols-2 gap-3">
              <div className="grid gap-2">
                <Label htmlFor="qty">{t("qty")}</Label>
                <Input id="qty" name="qty" inputMode="decimal" required defaultValue="1" />
              </div>
              {canManage ? (
                <div className="grid gap-2">
                  <Label htmlFor="unitPrice">{t("price")}</Label>
                  <Input id="unitPrice" name="unitPrice" inputMode="decimal" />
                </div>
              ) : (
                <input type="hidden" name="unitPrice" value="" />
              )}
            </div>
          </ActionForm>
        ) : null}
      </section>

      <section className="grid gap-2">
        <h2 className="text-lg font-semibold">{t("labourTitle")}</h2>
        {lines.labour.length === 0 ? (
          <p className="text-muted-foreground">{t("noLabour")}</p>
        ) : (
          <ul>
            {lines.labour.map((l) => (
              <li key={l.id} className="flex items-start justify-between gap-3 border-b py-2">
                <span className="min-w-0 flex-1">
                  <span className="block font-medium break-words">{l.description}</span>
                  {l.mechanicName ? <span className="text-sm text-muted-foreground">{l.mechanicName}</span> : null}
                </span>
                <span className="flex shrink-0 flex-col items-end gap-1">
                  <span className="num font-medium whitespace-nowrap">{formatBirr(l.amount, locale)}</span>
                  {open ? (
                    <ActionForm action={reverseLabourAction} submitLabel={t("remove")} variant="outline" className="inline">
                      <input type="hidden" name="job" value={job.id} />
                      <input type="hidden" name="id" value={l.id} />
                    </ActionForm>
                  ) : null}
                </span>
              </li>
            ))}
          </ul>
        )}
        {open ? (
          <ActionForm action={addLabourAction} submitLabel={t("addLabour")} doneLabel={t("saved")}>
            <input type="hidden" name="job" value={job.id} />
            <input type="hidden" name="mechanic" value={job.mechanicId ?? ""} />
            <LabourFields descriptionLabel={t("description")} amountLabel={t("amount")} suggestions={commonLabour} />
          </ActionForm>
        ) : null}
      </section>

      <section className="grid gap-2">
        <h2 className="text-lg font-semibold">{t("payments")}</h2>
        {lines.payments.length === 0 ? (
          <p className="text-muted-foreground">{t("noPayments")}</p>
        ) : (
          <ul>
            {lines.payments.map((p) => (
              <li key={p.id} className="grid gap-1 border-b py-2">
                <div className="flex justify-between gap-3">
                  <span className="min-w-0 text-muted-foreground">
                    {p.amount < 0 ? `${t("takenBack")} · ` : ""}
                    {t(`methods.${p.method === "chapa" ? "other" : p.method}`)} · {formatEthiopianDate(addisDay(new Date(p.createdAt)), locale)}
                  </span>
                  <span className={`num shrink-0 whitespace-nowrap ${fixes.takenBack.has(p.id) ? "line-through" : ""}`}>
                    {p.amount < 0 ? "− " : ""}
                    {formatBirr(Math.abs(p.amount), locale)}
                  </span>
                </div>
                {fixes.takenBack.has(p.id) ? <p className="text-sm break-words">{t("takenBackWhy", { reason: fixes.takenBack.get(p.id) ?? "" })}</p> : null}
                {canManage && p.amount > 0 && !fixes.takenBack.has(p.id) ? (
                  <details>
                    <summary className="inline-flex min-h-10 cursor-pointer items-center text-sm underline underline-offset-4">{t("takeBack")}</summary>
                    <ActionForm action={takePaymentBackAction} submitLabel={t("takeBackConfirm")} variant="destructive" className="grid gap-3 py-2 md:max-w-sm">
                      <input type="hidden" name="payment" value={p.id} />
                      <p className="text-sm text-muted-foreground">{job.status === "delivered" ? t("takeBackHintOwed") : t("takeBackHint")}</p>
                      <div className="grid gap-2">
                        <Label htmlFor={`why-${p.id}`}>{t("reason")}</Label>
                        <Input id={`why-${p.id}`} name="reason" required minLength={3} maxLength={200} placeholder={t("takeBackPlaceholder")} autoComplete="off" />
                      </div>
                    </ActionForm>
                  </details>
                ) : null}
              </li>
            ))}
          </ul>
        )}
        {job.balance > 0 && job.status !== "cancelled" ? (
          <JobPaymentForm jobId={job.id} balance={job.balance} />
        ) : null}
      </section>

      {open ? (
        <section className="grid gap-3">
          <h2 className="text-lg font-semibold">{t("details")}</h2>
          <ActionForm action={updateJobAction} submitLabel={t("saveDetails")} doneLabel={t("saved")} variant="outline">
            <input type="hidden" name="job" value={job.id} />
            <SelectField
              name="mechanic"
              label={tNew("mechanic")}
              defaultValue={job.mechanicId ?? ""}
              options={[
                { value: "", label: tJobs("noMechanic") },
                ...mechanics.map((m) => ({ value: m.id, label: m.name })),
                // Without his own line the list would stand on "no mechanic", and saving a reading would take him off the job.
                ...(job.mechanicId && !mechanics.some((m) => m.id === job.mechanicId) ? [{ value: job.mechanicId, label: `${job.mechanicName ?? ""} (${tSettings("inactive")})` }] : []),
              ]}
            />
            <div className="grid gap-2">
              <Label htmlFor="workDone">{t("workDone")}</Label>
              <textarea id="workDone" name="workDone" defaultValue={job.workDone ?? ""} maxLength={2000} rows={3} className="w-full rounded-md border border-input bg-card px-3 py-2 text-base outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50" />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="odometer">{tNew("odometer")}</Label>
              <Input id="odometer" name="odometer" inputMode="numeric" defaultValue={job.odometerKm ?? ""} autoComplete="off" />
            </div>
          </ActionForm>
        </section>
      ) : null}

      {nextSteps.length > 0 ? (
        <section className="grid gap-3">
          <h2 className="text-lg font-semibold">{t("next")}</h2>
          {notCharged.length > 0 ? (
            <p role="note" className="rounded-md border border-warning/50 bg-warning/10 p-3 text-sm break-words md:max-w-xl">
              {tApprovals("missing", { amount: formatBirr(notCharged.reduce((sum, a) => sum + a.amount, 0), locale), work: notCharged.map((a) => a.body).join(", ") })}
            </p>
          ) : null}
          {nextSteps.includes("ready") ? <p className="text-sm text-muted-foreground">{t("readyNote")}</p> : null}
          {nextSteps.includes("delivered") && job.balance > 0 ? <p className="text-sm text-muted-foreground">{t("creditNote")}</p> : null}
          <div className="grid gap-3">
            {nextSteps.map((status) => (
              <ActionForm key={status} action={setStatusAction} submitLabel={status === "in_progress" && job.status === "ready" ? t("backToRepair") : t(STATUS_LABEL[status]!)} variant={status === "delivered" || status === "ready" ? "default" : "outline"}>
                <input type="hidden" name="job" value={job.id} />
                <input type="hidden" name="status" value={status} />
                {status === "delivered" && job.balance > 0 && canManage ? (
                  <DateField name="due" label={t("due")} defaultValue={addisToday()} />
                ) : (
                  <input type="hidden" name="due" value="" />
                )}
              </ActionForm>
            ))}
            {job.status !== "ready" ? (
              <ActionForm action={setStatusAction} submitLabel={t("cancel")} variant="destructive">
                <input type="hidden" name="job" value={job.id} />
                <input type="hidden" name="status" value="cancelled" />
                <input type="hidden" name="due" value="" />
              </ActionForm>
            ) : null}
          </div>
        </section>
      ) : (
        <p className="text-muted-foreground">{t("closed")}</p>
      )}
    </div>
  );
}

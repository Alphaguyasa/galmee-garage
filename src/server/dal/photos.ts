import "server-only";
import { garageErrorKey, isWriteHold } from "@/lib/garage-errors";
import { PHOTO_BUCKET, storyPhotos, type JobPhoto, type PhotoStage } from "@/lib/job-photos";
import { readByIds } from "@/lib/read-pages";
import { createClient } from "@/lib/supabase/server";
import type { Result } from "@/server/dal/garage";

/** The links work for an hour: long enough to look at a job card, too short to be worth passing on. */
const LINK_SECONDS = 3600;

type PhotoRow = { id: string; job_id: string; stage: string; path: string; note: string | null; created_at: string };
const COLUMNS = "id, job_id, stage, path, note, created_at" as const;

/** Every photo needs its own link; they are asked for in one call. */
async function withLinks(rows: readonly PhotoRow[]): Promise<Map<string, JobPhoto>> {
  if (rows.length === 0) return new Map();
  const supabase = await createClient();
  // read-ok: a photo without a link is listed and says it cannot be shown now.
  const { data: links } = await supabase.storage.from(PHOTO_BUCKET).createSignedUrls(rows.map((r) => r.path), LINK_SECONDS);
  const urls = new Map((links ?? []).map((l) => [l.path, l.signedUrl || null]));
  return new Map(rows.map((r) => [r.id, { id: r.id, stage: r.stage as PhotoStage, note: r.note, createdAt: r.created_at, url: urls.get(r.path) ?? null }]));
}

/** The photos on a job card, oldest first, each with a short-lived link. */
export async function listJobPhotos(job: string): Promise<JobPhoto[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("gr_job_photos")
    .select(COLUMNS)
    .eq("job_id", job)
    .is("deleted_at", null)
    .order("created_at")
    .order("id")
    .limit(50);
  if (error) throw error;
  return [...(await withLinks(data)).values()];
}

export type VisitPhotos = { shown: JobPhoto[]; total: number };

/** For each of these jobs that has photos: how many, and the `perJob` that tell its story. */
export async function listVisitPhotos(jobIds: readonly string[], perJob: number): Promise<Map<string, VisitPhotos>> {
  if (jobIds.length === 0) return new Map();
  const supabase = await createClient();
  const rows = await readByIds<PhotoRow>(jobIds, (ids, from, to) =>
    supabase.from("gr_job_photos").select(COLUMNS).in("job_id", ids).is("deleted_at", null).order("created_at").order("id").range(from, to),
  );
  const byJob = new Map<string, PhotoRow[]>();
  for (const r of rows) byJob.set(r.job_id, [...(byJob.get(r.job_id) ?? []), r]);
  const picked = [...byJob].map(([job, all]) => ({ job, total: all.length, rows: storyPhotos(all.map((r) => ({ ...r, stage: r.stage as PhotoStage })), perJob) }));
  const linked = await withLinks(picked.flatMap((p) => p.rows));
  return new Map(picked.map((p) => [p.job, { total: p.total, shown: p.rows.flatMap((r) => linked.get(r.id) ?? []) }]));
}

/** The car's last visit before this one that has photos: what it looked like then settles whose scratch it is. */
export async function lastVisitPhotos(vehicle: string, beforeIso: string): Promise<{ job: { id: string; jobNo: number; openedAt: string }; photos: JobPhoto[]; total: number } | null> {
  const supabase = await createClient();
  const { data: jobs, error } = await supabase
    .from("gr_job_cards")
    .select("id, job_no, opened_at")
    .eq("vehicle_id", vehicle)
    .neq("status", "cancelled")
    .lt("opened_at", beforeIso)
    .order("opened_at", { ascending: false })
    .limit(20);
  if (error) throw error;
  if (jobs.length === 0) return null;
  const { data: rows, error: failed } = await supabase
    .from("gr_job_photos")
    .select(COLUMNS)
    .in("job_id", jobs.map((j) => j.id))
    .is("deleted_at", null)
    .order("created_at")
    .order("id");
  if (failed) throw failed;
  const job = jobs.find((j) => rows.some((r) => r.job_id === j.id));
  if (!job) return null;
  const all = rows.filter((r) => r.job_id === job.id);
  const linked = await withLinks(all);
  return { job: { id: job.id, jobNo: job.job_no, openedAt: job.opened_at }, photos: [...linked.values()], total: all.length };
}

/** Owner or manager, and only while the car is here and no money was taken (the database checks all of it). */
export async function deleteJobPhoto(id: string): Promise<Result> {
  const supabase = await createClient();
  const { data: path, error } = await supabase.rpc("gr_delete_job_photo", { p_photo: id });
  if (error) return { ok: false, error: error.code === "42501" && !isWriteHold(error.message) ? "not_allowed" : error.message.includes("photo_not_found") ? "not_found" : garageErrorKey(error.message) };
  // The photo is off the card now. If removing the file fails it stays in the private folder, where no screen links to it.
  const removed = await supabase.storage.from(PHOTO_BUCKET).remove([path]);
  if (removed.error) console.error("job photo file not removed", removed.error.message);
  return { ok: true, data: undefined };
}

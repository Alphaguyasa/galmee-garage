import "server-only";
import { garageErrorKey } from "@/lib/garage-errors";
import { PHOTO_BUCKET, type JobPhoto, type PhotoStage } from "@/lib/job-photos";
import { createClient } from "@/lib/supabase/server";
import type { Result } from "@/server/dal/garage";

/** The links work for an hour: long enough to look at a job card, too short to be worth passing on. */
const LINK_SECONDS = 3600;

/** The photos on a job card, oldest first, each with a short-lived link. */
export async function listJobPhotos(job: string): Promise<JobPhoto[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("gr_job_photos")
    .select("id, stage, path, note, created_at")
    .eq("job_id", job)
    .is("deleted_at", null)
    .order("created_at")
    .order("id")
    .limit(50);
  if (error) throw error;
  if (data.length === 0) return [];
  const { data: links } = await supabase.storage.from(PHOTO_BUCKET).createSignedUrls(data.map((r) => r.path), LINK_SECONDS);
  const urls = new Map((links ?? []).map((l) => [l.path, l.signedUrl || null]));
  return data.map((r) => ({ id: r.id, stage: r.stage as PhotoStage, note: r.note, createdAt: r.created_at, url: urls.get(r.path) ?? null }));
}

/** Owner or manager, and only while the car is here and no money was taken (the database checks all of it). */
export async function deleteJobPhoto(id: string): Promise<Result> {
  const supabase = await createClient();
  const { data: path, error } = await supabase.rpc("gr_delete_job_photo", { p_photo: id });
  if (error) return { ok: false, error: error.code === "42501" ? "not_allowed" : error.message.includes("photo_not_found") ? "not_found" : garageErrorKey(error.message) };
  // The photo is off the card now. If removing the file fails it stays in the private folder, where no screen links to it.
  const removed = await supabase.storage.from(PHOTO_BUCKET).remove([path]);
  if (removed.error) console.error("job photo file not removed", removed.error.message);
  return { ok: true, data: undefined };
}

import type { JobStatus } from "@/server/validation";

export const PHOTO_STAGES = ["before", "during", "after"] as const;
export type PhotoStage = (typeof PHOTO_STAGES)[number];
export const PHOTO_BUCKET = "gr-job-photos";
/** The database takes no more than this on one job. */
export const MAX_JOB_PHOTOS = 12;

export type JobPhoto = { id: string; stage: PhotoStage; note: string | null; createdAt: string; /** Short-lived link, null when it could not be made. */ url: string | null };

/** What a photo taken now most likely shows: the car as it came in, the work, or the finished job. */
export function stageFor(status: JobStatus): PhotoStage {
  if (status === "open") return "before";
  return status === "ready" || status === "delivered" ? "after" : "during";
}

export type RefusedReason = "refusedClosed" | "refusedFull" | "refusedOther";

/** Why the server would not take a photo that waited on the phone, in words the person can act on. */
export function refusedReason(message: string | undefined): RefusedReason {
  if (message?.includes("too_many_photos")) return "refusedFull";
  // A closed job already stops the file itself, and the storage service only says "row-level security".
  if (message?.includes("job_closed") || /row-level security/i.test(message ?? "")) return "refusedClosed";
  return "refusedOther";
}

export function byStage(photos: readonly JobPhoto[]): { stage: PhotoStage; photos: JobPhoto[] }[] {
  return PHOTO_STAGES.map((stage) => ({ stage, photos: photos.filter((p) => p.stage === stage) })).filter((g) => g.photos.length > 0);
}

/** A few photos that tell a visit's story: how the car came in, how it left, the work, then whatever else fits. */
export function storyPhotos<T extends Pick<JobPhoto, "stage">>(photos: readonly T[], max: number): T[] {
  const firstOf = (stage: PhotoStage) => photos.find((p) => p.stage === stage);
  const lead = [firstOf("before"), firstOf("after"), firstOf("during")].filter((p): p is T => p !== undefined).slice(0, max);
  const picked = new Set<T>(lead);
  for (const p of photos) if (picked.size < max) picked.add(p);
  // Shown in the order of the work, whatever order they were picked in.
  return PHOTO_STAGES.flatMap((stage) => photos.filter((p) => p.stage === stage && picked.has(p)));
}

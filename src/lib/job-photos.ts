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

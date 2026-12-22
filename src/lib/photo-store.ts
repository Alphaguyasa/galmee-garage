"use client";

import { createPhotoQueue, photoSender, type PhotoClient, type PhotoQueue } from "@/lib/galmee/photo-queue";
import { PHOTO_BUCKET } from "@/lib/job-photos";
import { createClient } from "@/lib/supabase/client";

const queues = new Map<string, PhotoQueue>();

/**
 * The job photos still on this phone. Each garage has its own store: someone who works for two garages and signs in to
 * the other one does not send photos there, they wait until the first garage is open again.
 */
export function getPhotoQueue(tenantId: string): PhotoQueue {
  let queue = queues.get(tenantId);
  if (!queue) {
    queue = createPhotoQueue({
      dbName: `galmee-garage-photos-${tenantId}`,
      send: photoSender({
        client: createClient() as unknown as PhotoClient,
        bucket: PHOTO_BUCKET,
        rpc: "gr_add_job_photo",
        args: (j) => ({ p_job: j.record, p_path: j.path, p_stage: j.meta.stage, p_note: j.meta.note || null }),
      }),
    });
    queues.set(tenantId, queue);
  }
  return queue;
}

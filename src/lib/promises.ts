/** The day (and hour) a car was promised for. */
export type Promised = { on: string; time: string | null };

/** `time` as the database gives it ("16:00:00") without the seconds. */
export const hourOf = (time: string | null) => (time ? time.slice(0, 5) : null);

/** Late from the hour on when one was given, else from the next day on. `now` is the clock in Addis Ababa, "14:05". */
export function promiseState(p: Promised, today: string, now: string): "late" | "today" | "later" {
  if (p.on < today) return "late";
  if (p.on > today) return "later";
  return p.time !== null && p.time <= now ? "late" : "today";
}

/** Cars still being worked on whose day is today or over, the longest overdue first, then by the hour. */
export function duePromises<J extends { id: string; status: string }>(jobs: readonly J[], promises: ReadonlyMap<string, Promised>, today: string): { job: J; promise: Promised }[] {
  return jobs
    .flatMap((job) => {
      const promise = promises.get(job.id);
      return promise && job.status !== "ready" && promise.on <= today ? [{ job, promise }] : [];
    })
    .sort((a, b) => a.promise.on.localeCompare(b.promise.on) || (a.promise.time ?? "24:00").localeCompare(b.promise.time ?? "24:00"));
}

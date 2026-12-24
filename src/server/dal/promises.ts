import "server-only";
import { garageErrorKey } from "@/lib/garage-errors";
import { hourOf, type Promised } from "@/lib/promises";
import { createClient } from "@/lib/supabase/server";
import type { Result } from "./garage";
import { getSession } from "./session";

/**
 * For when a car was promised (`gr_job_promises`). Newer than the generated types; a database without it says the table is
 * unknown, and then no screen offers it.
 */
type Failure = { message: string; code?: string } | null;
type Row = { job_id: string; ready_on: string; ready_time: string | null };
type Query = {
  eq(column: "job_id", value: string): Query;
  gte(column: "ready_on", value: string): Query;
  order(column: string, o?: { ascending: boolean }): Query;
  limit(n: number): PromiseLike<{ data: Row[] | null; error: Failure }>;
};
export type PromiseDb = {
  from(table: "gr_job_promises"): { select(columns: string): Query };
  rpc(fn: "gr_promise", args: { p_job: string; p_on: string | null; p_time: string | null }): PromiseLike<{ error: Failure }>;
};
const COLUMNS = "job_id, ready_on, ready_time";
const toPromise = (r: Row): Promised => ({ on: r.ready_on, time: hourOf(r.ready_time) });

function rows({ data, error }: { data: Row[] | null; error: Failure }): Row[] | null {
  if (error?.code === "PGRST205" || error?.code === "42P01") return null;
  if (error) throw new Error("load promises");
  return data ?? [];
}

/** `known` is false when the database cannot keep a promise yet. */
export async function getPromise(job: string): Promise<{ known: boolean; promise: Promised | null }> {
  await getSession();
  const found = await readPromise((await createClient()) as unknown as PromiseDb, job);
  return { known: found !== null, promise: found?.[0] ? toPromise(found[0]) : null };
}

const readPromise = async (db: PromiseDb, job: string) => rows(await db.from("gr_job_promises").select(COLUMNS).eq("job_id", job).limit(1));

/** What the customer sees behind the status link; the database shows only the job of that link. */
export async function publicPromise(client: unknown, job: string): Promise<Promised | null> {
  const found = await readPromise(client as PromiseDb, job);
  return found?.[0] ? toPromise(found[0]) : null;
}

/** Promises by job, from `since` on: jobs older than that are flagged by their days in the yard anyway. */
export async function listPromises(since: string): Promise<Map<string, Promised>> {
  await getSession();
  const db = (await createClient()) as unknown as PromiseDb;
  const found = rows(await db.from("gr_job_promises").select(COLUMNS).gte("ready_on", since).order("ready_on", { ascending: false }).order("job_id").limit(1000));
  return new Map((found ?? []).map((r) => [r.job_id, toPromise(r)]));
}

export async function setPromise(i: { job: string; on: string | null; time: string | null }): Promise<Result> {
  const db = (await createClient()) as unknown as PromiseDb;
  const { error } = await db.rpc("gr_promise", { p_job: i.job, p_on: i.on, p_time: i.time });
  return error ? { ok: false, error: garageErrorKey(error.message) } : { ok: true, data: undefined };
}

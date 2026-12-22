import "server-only";
import { quietCars, type QuietCar } from "@/lib/quiet-cars";
import { readByIds, readPages } from "@/lib/read-pages";
import { createClient } from "@/lib/supabase/server";

/** What one screen shows; more names than this nobody calls in a day. */
const SHOWN = 50;

export type QuietCarDTO = QuietCar & { plate: string; name: string; customerName: string | null; phone: string | null };

/** Cars that stopped coming, best customers first, with the owner to call. `total` counts them all. */
export async function listQuietCars(now = new Date()): Promise<{ cars: QuietCarDTO[]; total: number }> {
  const supabase = await createClient();
  const { rows } = await readPages(
    (from, to) => supabase.from("gr_job_cards").select("vehicle_id, status, opened_at, delivered_at, total").neq("status", "cancelled").order("id").range(from, to),
    100_000,
  );
  const all = quietCars(rows.map((r) => ({ vehicleId: r.vehicle_id, status: r.status, openedAt: r.opened_at, deliveredAt: r.delivered_at, total: Number(r.total) })), now);
  const shown = all.slice(0, SHOWN);
  if (shown.length === 0) return { cars: [], total: 0 };
  const vehicles = await readByIds(shown.map((c) => c.vehicleId), (ids, from, to) =>
    supabase.from("gr_vehicles").select("id, plate, make, model, customers(name, phone)").in("id", ids).order("id").range(from, to),
  );
  const byId = new Map(vehicles.map((v) => [v.id, v]));
  return {
    total: all.length,
    cars: shown.flatMap((c) => {
      const v = byId.get(c.vehicleId);
      return v
        ? [{ ...c, plate: v.plate, name: [v.make, v.model].filter(Boolean).join(" "), customerName: v.customers?.name ?? null, phone: v.customers?.phone ?? null }]
        : [];
    }),
  };
}

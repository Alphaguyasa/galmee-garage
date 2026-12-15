import { describe, expect, it } from "vitest";
import { comebackReport, findComeback, type ComebackJob } from "./comebacks";

const job = (id: string, o: Partial<ComebackJob> = {}): ComebackJob => ({
  id,
  vehicleId: "car-1",
  status: "delivered",
  openedAt: "2026-11-01T08:00:00Z",
  deliveredAt: "2026-11-02T16:00:00Z",
  mechanicId: "m1",
  mechanicName: "Kebede",
  ...o,
});

describe("findComeback", () => {
  const now = job("now", { status: "open", openedAt: "2026-11-14T09:00:00Z", deliveredAt: null });

  it("finds the latest hand-over before the job within 30 days", () => {
    const older = job("older", { deliveredAt: "2026-10-01T10:00:00Z" });
    const last = job("last");
    const c = findComeback(now, [older, last, now]);
    expect(c?.previous.id).toBe("last");
    expect(c?.days).toBe(11);
  });

  it("ignores other cars, cancelled or unfinished jobs, and hand-overs after the opening", () => {
    const history = [
      job("other-car", { vehicleId: "car-2" }),
      job("cancelled", { status: "cancelled" }),
      job("open", { status: "in_progress", deliveredAt: null }),
      job("later", { deliveredAt: "2026-11-20T10:00:00Z" }),
    ];
    expect(findComeback(now, history)).toBeNull();
  });

  it("counts exactly 30 days, not 31", () => {
    const at30 = job("a", { deliveredAt: "2026-10-15T09:00:00Z" });
    expect(findComeback(now, [at30])?.days).toBe(30);
    const at31 = job("b", { deliveredAt: "2026-10-14T08:00:00Z" });
    expect(findComeback(now, [at31])).toBeNull();
  });

  it("a cancelled job is never a comeback", () => {
    expect(findComeback({ ...now, status: "cancelled" }, [job("last")])).toBeNull();
  });
});

describe("comebackReport", () => {
  const jobs: ComebackJob[] = [
    // Before the period: handed over by Kebede, back 5 days later inside the period.
    job("j1", { openedAt: "2026-10-28T08:00:00Z", deliveredAt: "2026-10-29T12:00:00Z" }),
    job("j2", { openedAt: "2026-11-03T08:00:00Z", deliveredAt: "2026-11-04T12:00:00Z", mechanicId: "m2", mechanicName: "Lemma" }),
    // j2's car back after 20 days, still open.
    job("j3", { openedAt: "2026-11-24T08:00:00Z", status: "in_progress", deliveredAt: null, mechanicId: null, mechanicName: null }),
    // Another car, handed over by Kebede in the period, never back.
    job("k1", { vehicleId: "car-2", openedAt: "2026-11-05T08:00:00Z", deliveredAt: "2026-11-06T12:00:00Z" }),
  ];

  it("lists comebacks in the period, closest first, charged to the earlier job's mechanic", () => {
    const r = comebackReport(jobs, "2026-11-01T00:00:00Z", "2026-12-01T00:00:00Z");
    expect(r.comebacks.map((c) => [c.job.id, c.previous.id, c.days])).toEqual([
      ["j2", "j1", 4],
      ["j3", "j2", 19],
    ]);
    expect(r.handedOver).toBe(2);
    expect(r.byMechanic).toEqual([
      { mechanicId: "m1", name: "Kebede", handedOver: 1, comebacks: 1 },
      { mechanicId: "m2", name: "Lemma", handedOver: 1, comebacks: 1 },
    ]);
  });

  it("leaves out jobs opened outside the period", () => {
    const r = comebackReport(jobs, "2026-11-10T00:00:00Z", "2026-12-01T00:00:00Z");
    expect(r.comebacks.map((c) => c.job.id)).toEqual(["j3"]);
    expect(r.handedOver).toBe(0);
  });
});

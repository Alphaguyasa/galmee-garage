import { describe, expect, it } from "vitest";
import { lastFitted } from "./last-fitted";

describe("lastFitted", () => {
  it("lists each part once with its last fitting, km and count, newest first", () => {
    const rows = lastFitted([
      { status: "delivered", openedAt: "2026-11-01T08:00:00Z", deliveredAt: "2026-11-02T10:00:00Z", odometerKm: 120_000, parts: [{ name: "Oil filter", qty: 1 }, { name: "Engine oil 5W-30", qty: 4 }] },
      { status: "delivered", openedAt: "2026-05-01T08:00:00Z", deliveredAt: "2026-05-01T15:00:00Z", odometerKm: 110_000, parts: [{ name: "oil  filter", qty: 1 }, { name: "Brake pads front", qty: 1 }] },
      { status: "in_progress", openedAt: "2026-12-10T08:00:00Z", deliveredAt: null, odometerKm: null, parts: [{ name: "Wiper blade", qty: 1 }, { name: "Wiper blade", qty: 1 }] },
    ]);
    expect(rows).toEqual([
      { name: "Wiper blade", lastAt: "2026-12-10T08:00:00Z", lastKm: null, times: 1, qty: 2 },
      { name: "Engine oil 5W-30", lastAt: "2026-11-02T10:00:00Z", lastKm: 120_000, times: 1, qty: 4 },
      { name: "Oil filter", lastAt: "2026-11-02T10:00:00Z", lastKm: 120_000, times: 2, qty: 2 },
      { name: "Brake pads front", lastAt: "2026-05-01T15:00:00Z", lastKm: 110_000, times: 1, qty: 1 },
    ]);
  });

  it("ignores cancelled jobs and blank names", () => {
    expect(lastFitted([{ status: "cancelled", openedAt: "2026-01-01", deliveredAt: null, odometerKm: 1, parts: [{ name: "X", qty: 1 }] }])).toEqual([]);
    expect(lastFitted([{ status: "open", openedAt: "2026-01-01", deliveredAt: null, odometerKm: 1, parts: [{ name: "  ", qty: 1 }] }])).toEqual([]);
  });
});

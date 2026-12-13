import { describe, expect, it } from "vitest";
import { buildYardBoard, daysInYard } from "./yard-board";

const now = new Date("2026-12-13T07:00:00Z");
const job = (id: string, status: string, openedAt: string) => ({ id, status, openedAt });

describe("daysInYard", () => {
  it("counts whole days and never goes below 0", () => {
    expect(daysInYard("2026-12-13T06:00:00Z", now)).toBe(0);
    expect(daysInYard("2026-12-12T06:59:00Z", now)).toBe(1);
    expect(daysInYard("2026-12-05T06:00:00Z", now)).toBe(8);
    expect(daysInYard("2026-12-14T06:00:00Z", now)).toBe(0);
    expect(daysInYard("not a date", now)).toBe(0);
  });
});

describe("buildYardBoard", () => {
  const jobs = [
    job("a", "ready", "2026-12-12T08:00:00Z"),
    job("b", "waiting_parts", "2026-12-01T08:00:00Z"),
    job("c", "open", "2026-12-13T06:30:00Z"),
    job("d", "waiting_parts", "2026-12-10T08:00:00Z"),
    job("e", "delivered", "2026-11-01T08:00:00Z"),
    job("f", "in_progress", "2026-12-06T06:00:00Z"),
  ];

  it("flags a job in the yard more than 7 days", () => {
    const board = buildYardBoard(jobs, now);
    const all = board.groups.flatMap((g) => g.entries);
    expect(all.find((e) => e.job.id === "b")).toMatchObject({ days: 11, stale: true });
    expect(all.find((e) => e.job.id === "f")).toMatchObject({ days: 7, stale: false });
    expect(board.stale).toBe(1);
  });

  it("groups by status in yard order, oldest first, and drops delivered jobs", () => {
    const board = buildYardBoard(jobs, now);
    expect(board.groups.map((g) => [g.status, g.entries.map((e) => e.job.id)])).toEqual([
      ["open", ["c"]],
      ["in_progress", ["f"]],
      ["waiting_parts", ["b", "d"]],
      ["ready", ["a"]],
    ]);
    expect(board.total).toBe(5);
    expect(board.counts).toEqual({ open: 1, in_progress: 1, waiting_parts: 2, ready: 1 });
  });

  it("an empty yard has no groups", () => {
    expect(buildYardBoard([], now)).toEqual({ groups: [], total: 0, stale: 0, counts: { open: 0, in_progress: 0, waiting_parts: 0, ready: 0 } });
  });
});

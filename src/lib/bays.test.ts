import { describe, expect, it } from "vitest";
import { bayDay, bookingTimes, clock, clockLabel, ethClock, firstFreeStart, freeSpans, minutesOn, nextFreeSlots } from "./bays";

describe("clocks", () => {
  it("writes the 24-hour clock", () => {
    expect([0, 545, 1440].map(clock)).toEqual(["00:00", "09:05", "24:00"]);
  });
  it("writes the Ethiopian clock, which starts at six in the morning", () => {
    expect(ethClock(6 * 60, "am")).toBe("12:00 ጠዋት");
    expect(ethClock(9 * 60, "am")).toBe("3:00 ጠዋት");
    expect(ethClock(12 * 60 + 30, "om")).toBe("6:30 waaree booda");
    expect(ethClock(19 * 60, "am")).toBe("1:00 ምሽት");
    expect(ethClock(0, "om")).toBe("6:00 halkan");
    expect(ethClock(1440, "om")).toBe("6:00 halkan");
  });
  it("shows both clocks only where people use both", () => {
    expect(clockLabel(540, "en")).toBe("09:00");
    expect(clockLabel(540, "am")).toBe("09:00 (3:00 ጠዋት)");
  });
});

describe("booking times", () => {
  it("are Addis Ababa wall-clock times", () => {
    expect(bookingTimes("2026-12-22", 9 * 60, 90)).toEqual({ starts: "2026-12-22T06:00:00.000Z", ends: "2026-12-22T07:30:00.000Z" });
  });
  it("come back as minutes of the day, cut at midnight", () => {
    const { starts, ends } = bookingTimes("2026-12-22", 21 * 60, 360);
    expect(minutesOn("2026-12-22", starts, ends)).toEqual({ from: 1260, to: 1440 });
    expect(minutesOn("2026-12-23", starts, ends)).toEqual({ from: 0, to: 180 });
  });
});

describe("freeSpans", () => {
  it("is the whole working day when nothing is booked", () => {
    expect(freeSpans([])).toEqual([{ from: 480, to: 1080 }]);
  });
  it("leaves out bookings, also overlapping, unsorted and outside hours", () => {
    expect(freeSpans([{ from: 780, to: 900 }, { from: 400, to: 540 }, { from: 840, to: 960 }, { from: 1100, to: 1200 }])).toEqual([
      { from: 540, to: 780 },
      { from: 960, to: 1080 },
    ]);
  });
  it("drops gaps shorter than half an hour and time already past", () => {
    expect(freeSpans([{ from: 500, to: 1060 }])).toEqual([]);
    expect(freeSpans([], 605)).toEqual([{ from: 630, to: 1080 }]);
    expect(freeSpans([], 1200)).toEqual([]);
  });
  it("gives the form its first start time", () => {
    expect(firstFreeStart([[{ from: 600, to: 700 }], [{ from: 545, to: 700 }]])).toBe(570);
    expect(firstFreeStart([[], []])).toBe(480);
  });
});

describe("bayDay", () => {
  it("falls back to today", () => {
    for (const bad of [undefined, "", "x", "2026-02-31", "1999-01-01", "2030-01-01"]) expect(bayDay(bad, "2026-12-22")).toBe("2026-12-22");
    expect(bayDay("2026-12-24", "2026-12-22")).toBe("2026-12-24");
  });
});

describe("nextFreeSlots", () => {
  const book = (bayId: string, day: string, start: number, length: number) => {
    const { starts, ends } = bookingTimes(day, start, length);
    return { bayId, startsAt: starts, endsAt: ends };
  };
  const at = { today: "2026-12-22", nowMinutes: 0 };

  it("offers the bay that is free first, one time a day", () => {
    const bookings = [book("a", "2026-12-22", 480, 240), book("b", "2026-12-22", 480, 60)];
    expect(nextFreeSlots(["a", "b"], bookings, { ...at, length: 120, max: 2 })).toEqual([
      { day: "2026-12-22", bayId: "b", start: 540 },
      { day: "2026-12-23", bayId: "a", start: 480 },
    ]);
  });
  it("skips gaps the job does not fit in and days that are full", () => {
    const bookings = [book("a", "2026-12-22", 540, 480), book("a", "2026-12-23", 360, 720)];
    expect(nextFreeSlots(["a"], bookings, { ...at, length: 120, max: 1 })).toEqual([{ day: "2026-12-24", bayId: "a", start: 480 }]);
    expect(nextFreeSlots(["a"], bookings, { ...at, length: 60, max: 1 })).toEqual([{ day: "2026-12-22", bayId: "a", start: 480 }]);
  });
  it("does not offer time already past, and starts on a half hour", () => {
    expect(nextFreeSlots(["a"], [], { ...at, nowMinutes: 605, length: 60, max: 1 })[0].start).toBe(630);
    expect(nextFreeSlots(["a"], [], { ...at, nowMinutes: 1070, length: 60, max: 1 })[0].day).toBe("2026-12-23");
    expect(nextFreeSlots(["a"], [book("a", "2026-12-22", 480, 75)], { ...at, length: 60, max: 1 })[0].start).toBe(570);
  });
  it("counts a booking that runs over midnight on both days", () => {
    expect(nextFreeSlots(["a"], [book("a", "2026-12-22", 1020, 1020)], { ...at, nowMinutes: 1000, length: 60, max: 1 })).toEqual([{ day: "2026-12-23", bayId: "a", start: 600 }]);
  });
  it("gives up when the job is longer than a working day or there is no bay", () => {
    expect(nextFreeSlots(["a"], [], { ...at, length: 720 })).toEqual([]);
    expect(nextFreeSlots([], [], { ...at, length: 60 })).toEqual([]);
  });
});

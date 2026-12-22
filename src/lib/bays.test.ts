import { describe, expect, it } from "vitest";
import { bayDay, bookingTimes, clock, clockLabel, ethClock, firstFreeStart, freeSpans, minutesOn } from "./bays";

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

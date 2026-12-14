import { describe, expect, it } from "vitest";
import { addisDay, addMonths, nextService } from "./service-sticker";

describe("addMonths", () => {
  it("adds whole months and rolls the year", () => {
    expect(addMonths("2026-12-14", 3)).toBe("2027-03-14");
    expect(addMonths("2026-05-01", 6)).toBe("2026-11-01");
  });
  it("clamps to the end of a shorter month, like Postgres", () => {
    expect(addMonths("2027-01-31", 1)).toBe("2027-02-28");
    expect(addMonths("2028-01-31", 1)).toBe("2028-02-29");
    expect(addMonths("2026-08-31", 1)).toBe("2026-09-30");
  });
});

describe("nextService", () => {
  it("counts km from this job's odometer and months from its hand-over day", () => {
    expect(nextService({ everyKm: 5000, everyMonths: 6 }, 84250, "2026-12-14")).toEqual({ nextKm: 89250, nextDate: "2027-06-14" });
  });
  it("km only, or months only", () => {
    expect(nextService({ everyKm: 5000, everyMonths: null }, 1000, "2026-12-14")).toEqual({ nextKm: 6000, nextDate: null });
    expect(nextService({ everyKm: null, everyMonths: 3 }, null, "2026-12-14")).toEqual({ nextKm: null, nextDate: "2027-03-14" });
  });
  it("a km plan without an odometer reading still gives the date when there is one", () => {
    expect(nextService({ everyKm: 5000, everyMonths: 6 }, null, "2026-12-14")).toEqual({ nextKm: null, nextDate: "2027-06-14" });
  });
  it("nothing to print without a plan, or with a km-only plan and no reading", () => {
    expect(nextService(null, 1000, "2026-12-14")).toBeNull();
    expect(nextService({ everyKm: 5000, everyMonths: null }, null, "2026-12-14")).toBeNull();
  });
});

describe("addisDay", () => {
  it("a late-evening UTC hand-over is already the next day in Addis Ababa", () => {
    expect(addisDay("2026-12-13T22:30:00Z")).toBe("2026-12-14");
    expect(addisDay("2026-12-13T20:59:00Z")).toBe("2026-12-13");
  });
});

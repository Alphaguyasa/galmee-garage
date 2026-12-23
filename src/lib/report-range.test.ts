import { describe, expect, it } from "vitest";
import { parseReportRange, reportRangeDates, reportDays, parseEthiopianMonth } from "./report-range";

describe("report ranges", () => {
  it("falls back to 14 days for unknown values", () => {
    expect(parseReportRange("week")).toBe("week");
    expect(parseReportRange("9")).toBe("14");
    expect(parseReportRange(null)).toBe("14");
  });

  it("today is a single day", () => {
    expect(reportRangeDates("today", "2026-11-10")).toEqual({ from: "2026-11-10", to: "2026-11-10" });
  });

  it("week starts on Monday", () => {
    // 2026-11-10 is a Tuesday; 2026-11-09 a Monday; 2026-11-15 a Sunday.
    expect(reportRangeDates("week", "2026-11-10").from).toBe("2026-11-09");
    expect(reportRangeDates("week", "2026-11-09").from).toBe("2026-11-09");
    expect(reportRangeDates("week", "2026-11-15").from).toBe("2026-11-09");
  });

  it("month starts on the first of the Ethiopian month", () => {
    // Hidar 1, 2019 E.C. is 2026-11-10.
    expect(reportRangeDates("month", "2026-11-10").from).toBe("2026-11-10");
    expect(reportRangeDates("month", "2026-11-09").from).toBe("2026-10-11");
    // Pagume 2018 E.C. (leap year: 6 days) starts 2026-09-06.
    expect(reportRangeDates("month", "2026-09-10")).toEqual({ from: "2026-09-06", to: "2026-09-10" });
  });

  it("last N days include today", () => {
    expect(reportRangeDates("7", "2026-11-10").from).toBe("2026-11-04");
    expect(reportRangeDates("30", "2026-11-10").from).toBe("2026-10-12");
  });
});

describe("reportDays", () => {
  const today = "2026-12-23"; // Tahsas 14, 2019
  it("goes back to any month, whole", () => {
    expect(reportDays({ month: "2019-03" }, today)).toEqual({ range: null, month: { year: 2019, month: 3 }, from: "2026-11-10", to: "2026-12-09", query: "month=2019-03" });
    expect(reportDays({ month: "2018-13" }, today)).toMatchObject({ from: "2026-09-06", to: "2026-09-10" });
  });
  it("the current month is the range that ends today", () => {
    for (const asked of [{ month: "2019-04" }, { range: "month" }]) expect(reportDays(asked, today)).toEqual({ range: "month", month: { year: 2019, month: 4 }, from: "2026-12-10", to: today, query: "range=month" });
  });
  it("a month to come, a broken one or nothing gives the usual days", () => {
    for (const asked of [{ month: "2019-05" }, { month: "x" }, {}, { range: "99" }]) expect(reportDays(asked, today)).toMatchObject({ range: "14", month: null, query: "range=14" });
    expect(reportDays({}, today, "month").range).toBe("month");
    expect(parseEthiopianMonth("2019-14")).toBeNull();
  });
});

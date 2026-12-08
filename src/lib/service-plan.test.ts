import { describe, expect, it } from "vitest";
import { parseServicePlan, serviceState } from "./service-plan";

describe("parseServicePlan", () => {
  it.each([
    ["5000", "", { ok: true, everyKm: 5000, everyMonths: null }],
    ["", "6", { ok: true, everyKm: null, everyMonths: 6 }],
    ["10,000", "12", { ok: true, everyKm: 10000, everyMonths: 12 }],
    ["", "", { ok: false, error: "service_none" }],
    ["400", "", { ok: false, error: "service_km" }],
    ["100001", "", { ok: false, error: "service_km" }],
    ["5.5", "", { ok: false, error: "service_km" }],
    ["", "0", { ok: false, error: "service_months" }],
    ["", "37", { ok: false, error: "service_months" }],
    ["5000", "x", { ok: false, error: "service_months" }],
  ])("%s km, %s months", (km, months, want) => expect(parseServicePlan(km, months)).toEqual(want));
});

describe("serviceState", () => {
  const today = "2026-12-08";
  const row = (nextDate: string | null, nextKm: number | null = null) => ({ nextDate, nextKm, lastKm: null, lastDate: null });
  it("is due on or after the date, soon within a week, ok later", () => {
    expect(serviceState(row("2026-12-01"), today)).toBe("due");
    expect(serviceState(row("2026-12-08"), today)).toBe("due");
    expect(serviceState(row("2026-12-15"), today)).toBe("soon");
    expect(serviceState(row("2026-12-16"), today)).toBe("ok");
  });
  it("is unknown before the first handed-over job and ok when only km is known", () => {
    expect(serviceState(row(null), today)).toBe("unknown");
    expect(serviceState(row(null, 85000), today)).toBe("ok");
  });
});

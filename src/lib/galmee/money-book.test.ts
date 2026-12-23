import { describe, expect, it } from "vitest";
import { moneyBook, moneyBookStrings, type BookPayment } from "./money-book";

const pay = (day: string, amount: number, method = "cash", clock = "09:00"): BookPayment => ({ day, clock, amount, method, reference: null, forWhat: "Stay", by: "Hana" });
const name = (m: string) => (m === "cash" ? "Cash" : m);

describe("moneyBook", () => {
  it("one line per day with every way of paying, and the sums", () => {
    const [days] = moneyBook("en", [pay("2026-12-11", 0.1), pay("2026-12-10", 200, "telebirr"), pay("2026-12-11", 0.2), pay("2026-12-11", -0.1)], name, [{ title: "Rooms", values: new Map([["2026-12-09", 3], ["2026-12-10", 2], ["2026-12-08", 0]]) }]);
    expect(days.rows).toEqual([
      ["Date", "Date (E.C.)", "Rooms", "Payments", "Money taken in", "Cash", "telebirr"],
      ["2026-12-09", "Hidar 30, 2019", 3, 0, 0, 0, 0],
      ["2026-12-10", "Tahsas 1, 2019", 2, 1, 200, 0, 200],
      ["2026-12-11", "Tahsas 2, 2019", 0, 3, 0.2, 0.2, 0],
      ["Total", null, 5, 4, 200.2, 0.2, 200],
    ]);
  });

  it("lists the payments in order of time", () => {
    const [, list] = moneyBook("en", [pay("2026-12-11", 5), pay("2026-12-10", 7, "cash", "17:00"), pay("2026-12-10", 6, "cash", "08:00")], name);
    expect(list.rows.slice(1).map((r) => [r[0], r[2], r[3], r[6], r[7]])).toEqual([["2026-12-10", "08:00", 6, "Stay", "Hana"], ["2026-12-10", "17:00", 7, "Stay", "Hana"], ["2026-12-11", "09:00", 5, "Stay", "Hana"]]);
  });

  it("speaks the three languages and falls back to English", () => {
    expect(new Set(["am", "om", "en"].map((l) => moneyBookStrings(l).days)).size).toBe(3);
    expect(moneyBook("fr", [pay("2026-12-11", 5)], name)[0].name).toBe("By day");
  });
});

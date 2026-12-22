import { describe, expect, it } from "vitest";
import { agreed, freeLines, isOnJob, type Approval } from "./approvals";

const a = (over: Partial<Approval>): Approval => ({
  id: "a", body: "Brake pads", amount: 1800, status: "approved", note: "Sara, by phone", byName: "Hana", createdAt: "2026-12-22T08:00:00Z", partId: null, labourId: null, ...over,
});
const lines = { parts: [{ id: "p1" }, { id: "p2" }], labour: [{ id: "l1" }] };

describe("approvals", () => {
  it("are on the job only while their line is still there", () => {
    expect(isOnJob(a({ partId: "p1" }), lines)).toBe(true);
    expect(isOnJob(a({ labourId: "l1" }), lines)).toBe(true);
    expect(isOnJob(a({ partId: "removed" }), lines)).toBe(false);
    expect(isOnJob(a({}), lines)).toBe(false);
  });

  it("offer only lines no other answer is tied to; a cancelled entry frees its line", () => {
    const list = [a({ partId: "p1" }), a({ id: "b", labourId: "l1", status: "cancelled" })];
    expect(freeLines(list, lines)).toEqual({ parts: [{ id: "p2" }], labour: [{ id: "l1" }] });
  });

  it("only what the customer said yes to goes on the invoice", () => {
    const list = [a({ id: "1" }), a({ id: "2", status: "declined" }), a({ id: "3", status: "cancelled" }), a({ id: "4", status: "pending" })];
    expect(agreed(list).map((x) => x.id)).toEqual(["1"]);
  });
});

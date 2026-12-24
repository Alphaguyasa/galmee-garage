import { describe, expect, it } from "vitest";
import { duePromises, hourOf, promiseState } from "./promises";

const T = "2026-12-24";

describe("the day a car was promised for", () => {
  it("is late after its hour, or the day after when no hour was said", () => {
    expect(promiseState({ on: T, time: "14:00" }, T, "13:59")).toBe("today");
    expect(promiseState({ on: T, time: "14:00" }, T, "14:00")).toBe("late");
    expect(promiseState({ on: T, time: null }, T, "23:00")).toBe("today");
    expect(promiseState({ on: "2026-12-23", time: null }, T, "08:00")).toBe("late");
    expect(promiseState({ on: "2026-12-25", time: "08:00" }, T, "09:00")).toBe("later");
  });

  it("lists what is due, the oldest first, without cars that are ready", () => {
    const jobs = [{ id: "a", status: "open" }, { id: "b", status: "in_progress" }, { id: "c", status: "ready" }, { id: "d", status: "open" }, { id: "e", status: "open" }, { id: "f", status: "open" }];
    const promises = new Map([["a", { on: T, time: null }], ["b", { on: T, time: "10:00" }], ["c", { on: "2026-12-20", time: null }], ["d", { on: "2026-12-22", time: null }], ["e", { on: "2026-12-26", time: null }]]);
    expect(duePromises(jobs, promises, T).map((x) => x.job.id)).toEqual(["d", "b", "a"]);
  });

  it("shows the hour without seconds", () => {
    expect(hourOf("16:30:00")).toBe("16:30");
    expect(hourOf(null)).toBeNull();
  });
});

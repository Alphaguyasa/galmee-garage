import { describe, expect, it } from "vitest";
import { owedTogether, splitOverJobs } from "./pay-jobs";

const jobs = [{ id: "a", jobNo: 1, plate: "AA 1", balance: 100.5 }, { id: "b", jobNo: 2, plate: "AA 2", balance: 0 }, { id: "c", jobNo: 3, plate: "AA 3", balance: 400 }];

describe("one payment for several jobs", () => {
  it("pays the oldest job off first", () => {
    expect(splitOverJobs(300, jobs)).toEqual([{ job: "a", amount: 100.5 }, { job: "c", amount: 199.5 }]);
    expect(splitOverJobs(500.5, jobs)).toEqual([{ job: "a", amount: 100.5 }, { job: "c", amount: 400 }]);
  });
  it("refuses nothing and too much", () => {
    for (const n of [0, -1, Number.NaN, 500.51]) expect(splitOverJobs(n, jobs)).toBeNull();
    expect(owedTogether(jobs)).toBe(500.5);
  });
});

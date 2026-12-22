import { describe, expect, it } from "vitest";
import { byStage, refusedReason, stageFor, type JobPhoto } from "./job-photos";

describe("job photos", () => {
  it("starts from the stage the job is in", () => {
    expect(stageFor("open")).toBe("before");
    expect(stageFor("in_progress")).toBe("during");
    expect(stageFor("waiting_parts")).toBe("during");
    expect(stageFor("ready")).toBe("after");
  });

  it("says why a waiting photo was not taken", () => {
    expect(refusedReason("too_many_photos")).toBe("refusedFull");
    expect(refusedReason("job_closed")).toBe("refusedClosed");
    expect(refusedReason("new row violates row-level security policy")).toBe("refusedClosed");
    expect(refusedReason("bad_file")).toBe("refusedOther");
    expect(refusedReason(undefined)).toBe("refusedOther");
  });

  it("groups before, during, after in that order and leaves empty groups out", () => {
    const p = (id: string, stage: JobPhoto["stage"]): JobPhoto => ({ id, stage, note: null, createdAt: "2026-12-22T08:00:00Z", url: null });
    expect(byStage([p("1", "after"), p("2", "before"), p("3", "before")]).map((g) => [g.stage, g.photos.map((x) => x.id)])).toEqual([
      ["before", ["2", "3"]],
      ["after", ["1"]],
    ]);
  });
});

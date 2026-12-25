import { describe, expect, it } from "vitest";
import { garageErrorKey, isWriteHold } from "./garage-errors";

describe("garageErrorKey", () => {
  it("says read-only when the subscription is not paid or the account is held", () => {
    expect(garageErrorKey("locked")).toBe("locked");
    expect(garageErrorKey("paused")).toBe("locked");
  });
  it("does not take other refusals for the lock", () => {
    expect(isWriteHold("photo_locked")).toBe(false);
    expect(garageErrorKey("photo_locked")).toBe("photo_locked");
    expect(garageErrorKey("overpayment")).toBe("overpayment");
    expect(garageErrorKey("something else")).toBe("generic");
    expect(garageErrorKey(undefined)).toBe("generic");
  });
});

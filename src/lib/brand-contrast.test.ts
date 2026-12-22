import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { contrast, themes, token } from "./galmee/contrast";

// The garage's own pair, on top of the kit's token checks: the plate keeps its yellow in the dark theme, so the
// ink on it must stay dark there too.
const css = readFileSync(fileURLToPath(new URL("../app/globals.css", import.meta.url)), "utf8");

describe("plate yellow", () => {
  const { light, dark } = themes(css);
  it.each([
    ["light", light],
    ["dark", dark],
  ])("ink on the plate meets 4.5:1 in the %s theme", (_name, t) => {
    expect(contrast(token(t, "on-plate"), token(t, "plate"))).toBeGreaterThanOrEqual(4.5);
  });
});

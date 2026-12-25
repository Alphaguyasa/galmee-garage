import { describe, expect, it } from "vitest";
import { customerInvite, customerTelegramStrings } from "./customer-telegram";

const URL = "https://t.me/galmee_bot?start=ABCDEFGHJKLMNPQRSTUVWXYZ23";

describe("customer telegram", () => {
  it("has every word in every language and falls back to Amharic", () => {
    const keys = Object.keys(customerTelegramStrings("en")).sort();
    for (const lang of ["am", "om"]) expect(Object.keys(customerTelegramStrings(lang)).sort()).toEqual(keys);
    expect(customerTelegramStrings("fr")).toBe(customerTelegramStrings("am"));
  });

  it("names the business and carries the link", () => {
    for (const lang of ["am", "om", "en"]) {
      const text = customerInvite(lang, " Abdi ", URL);
      expect(text.startsWith("Abdi")).toBe(true);
      expect(text).toContain(`${URL} `);
    }
  });
});

import { describe, expect, it } from "vitest";
import { platesLine, smsHref, telegramShareHref } from "./payment-reminder";

describe("payment reminder helpers", () => {
  it("lists each plate once, at most three", () => {
    expect(platesLine(["AA 3-B12345", "AA 3-B12345", "OR 2-A54321"])).toBe("AA 3-B12345, OR 2-A54321");
    expect(platesLine(["A", "B", "C", "D"])).toBe("A, B, C…");
    expect(platesLine([" ", ""])).toBe("");
  });
  it("sms link keeps the number's digits and the message intact", () => {
    const href = smsHref("+251 911-22 33 44", "ብር 1,200.00 ቀሪ");
    expect(href.startsWith("sms:+251911223344?body=")).toBe(true);
    expect(decodeURIComponent(href.split("body=")[1])).toBe("ብር 1,200.00 ቀሪ");
    expect(smsHref("0911 223344", "x")).toBe("sms:0911223344?body=x");
  });
  it("telegram share carries the text", () => {
    expect(decodeURIComponent(telegramShareHref("Hello & thanks").split("url=")[1])).toBe("Hello & thanks");
  });
});

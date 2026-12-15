import { describe, expect, it } from "vitest";
import { buildInvoiceMessage, type InvoiceMessageInput } from "./invoice-message";

const base: InvoiceMessageInput = {
  garage: "Abdi Garage",
  title: "Job invoice No. 12",
  date: "5 Tahsas 2019",
  vehicle: "Car: AA 3-B12345 Toyota Vitz",
  odometer: "Odometer: 120,000 km",
  partsLabel: "Parts",
  labourLabel: "Labour",
  parts: [
    { name: "Oil filter", qty: 1, amount: "ETB 350.00" },
    { name: "Engine  oil\n5W-30", qty: 4, amount: "ETB 2,400.00" },
  ],
  labour: [{ name: "Oil change (Kebede)", amount: "ETB 300.00" }],
  totals: [
    { label: "Total", amount: "ETB 3,050.00" },
    { label: "Balance", amount: "ETB 1,050.00" },
  ],
  moreLines: (n) => `${n} more lines on the paper invoice`,
  footer: "Thank you. Drive safely.",
};

describe("buildInvoiceMessage", () => {
  it("lays out header, parts, labour, totals and footer", () => {
    expect(buildInvoiceMessage(base)).toBe(
      [
        "Abdi Garage",
        "Job invoice No. 12 · 5 Tahsas 2019",
        "Car: AA 3-B12345 Toyota Vitz",
        "Odometer: 120,000 km",
        "",
        "Parts:",
        "- Oil filter: ETB 350.00",
        "- Engine oil 5W-30 ×4: ETB 2,400.00",
        "",
        "Labour:",
        "- Oil change (Kebede): ETB 300.00",
        "",
        "Total: ETB 3,050.00",
        "Balance: ETB 1,050.00",
        "",
        "Thank you. Drive safely.",
      ].join("\n"),
    );
  });

  it("skips empty sections, a missing odometer and an empty footer", () => {
    const text = buildInvoiceMessage({ ...base, odometer: null, parts: [], footer: "  " });
    expect(text).not.toContain("Parts:");
    expect(text).not.toContain("Odometer");
    expect(text.endsWith("Balance: ETB 1,050.00")).toBe(true);
  });

  it("summarises lines past the limit across both sections, totals always shown", () => {
    const parts = Array.from({ length: 3 }, (_, i) => ({ name: `Part ${i + 1}`, qty: 1, amount: "ETB 1.00" }));
    const text = buildInvoiceMessage({ ...base, parts }, 2);
    expect(text).toContain("- Part 2: ETB 1.00");
    expect(text).not.toContain("Part 3");
    expect(text).not.toContain("Labour:");
    expect(text).toContain("2 more lines on the paper invoice");
    expect(text).toContain("Total: ETB 3,050.00");
  });
});

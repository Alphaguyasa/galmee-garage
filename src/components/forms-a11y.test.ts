// @vitest-environment jsdom
/**
 * Accessibility check for the garage form parts: the shared day and select fields, job payment and labour lines, rendered the
 * way their pages render them, in all three languages, through axe-core's WCAG
 * 2.1 A/AA rules (labels, names, ids, roles). Colour contrast is checked on
 * the tokens by src/lib/galmee/contrast.test.ts.
 */
import { createElement, type FC, type ReactElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { NextIntlClientProvider } from "next-intl";
import { describe, expect, it, vi } from "vitest";
import am from "../../messages/am.json";
import en from "../../messages/en.json";
import om from "../../messages/om.json";
import { axeViolations } from "@/lib/galmee/a11y-check";
import { DateField, SelectField } from "./garage/fields";
import { JobPaymentForm } from "./garage/job-payment-form";
import { LabourFields } from "./garage/labour-fields";

// Forms post to server actions and use the app router; the check only renders them.

vi.mock("next/navigation", () => ({ useRouter: () => ({ push() {}, refresh() {}, replace() {} }), usePathname: () => "/" }));

const MESSAGES = { en, am, om } as const;
const LANGS = ["en", "am", "om"] as const;
const Intl = NextIntlClientProvider as unknown as FC<{ locale: string; messages: object; timeZone: string; children?: ReactNode }>;

const cases: [string, () => ReactElement][] = [
  ["DateField", () => createElement(DateField, { name: "day", label: "Day", defaultValue: "2026-12-21" })],
  ["SelectField", () => createElement(SelectField, { name: "kind", label: "Kind", options: [{ value: "a", label: "A" }, { value: "b", label: "B" }] })],
  ["JobPaymentForm", () => createElement(JobPaymentForm, { jobId: "j1", balance: 250000 })],
  ["LabourFields", () => createElement(LabourFields, { descriptionLabel: "Work", amountLabel: "Amount", suggestions: [{ description: "Oil change", amount: 50000, uses: 4 }] })],
];

const render = (el: ReactElement, lang: (typeof LANGS)[number]) =>
  renderToStaticMarkup(createElement(Intl, { locale: lang, messages: MESSAGES[lang], timeZone: "Africa/Addis_Ababa" }, el));

describe("garage forms pass axe (WCAG 2.1 A/AA, contrast checked on the tokens)", () => {
  for (const [name, el] of cases) {
    it(name, async () => {
      for (const lang of LANGS) {
        const html = render(el(), lang);
        expect(html, `${name} (${lang}) renders a field`).toMatch(/<(input|select|textarea)\b/);
        expect(await axeViolations(html, lang), `${name} (${lang})`).toEqual([]);
      }
    });
  }
});

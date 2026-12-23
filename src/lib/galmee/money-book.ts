/**
 * The money of a month for the accountant, as rows for an Excel file: one line per day with a column for every way of
 * paying, and every payment with its number. Self-contained, so every Galmee app copies it unchanged; what a payment
 * was for (a stay, a job, an old balance) comes from the app. Money given back is a negative amount.
 */
import { formatEthDay, type EthLang } from "./eth-calendar";

type Cell = string | number | null;
export type BookPayment = { day: string; clock: string; amount: number; method: string; reference: string | null; forWhat: string; by: string | null };
/** More columns between the date and the money, taken from the app's own report: rooms sold, visits, trips. */
export type BookColumn = { title: string; values: ReadonlyMap<string, number> };

type Words = { days: string; payments: string; date: string; ethDate: string; time: string; number: string; total: string; amount: string; method: string; reference: string; forWhat: string; by: string; sum: string; download: string };
const WORDS: Record<EthLang, Words> = {
  en: { days: "By day", payments: "Payments", date: "Date", ethDate: "Date (E.C.)", time: "Time", number: "Payments", total: "Money taken in", amount: "Amount (birr)", method: "How paid", reference: "Transaction number", forWhat: "For", by: "Taken by", sum: "Total", download: "For the accountant (Excel)" },
  am: { days: "በቀን", payments: "ክፍያዎች", date: "ቀን (ጎርጎርዮስ)", ethDate: "ቀን (ዓ.ም.)", time: "ሰዓት", number: "የክፍያ ብዛት", total: "የገባ ገንዘብ", amount: "መጠን (ብር)", method: "የክፍያ መንገድ", reference: "የግብይት ቁጥር", forWhat: "ለ", by: "የተቀበለው", sum: "ድምር", download: "ለሒሳብ ባለሙያ (Excel)" },
  om: { days: "Guyyaan", payments: "Kaffaltiiwwan", date: "Guyyaa (A.L.A.)", ethDate: "Guyyaa (A.L.I.)", time: "Sa'aatii", number: "Baay'ina kaffaltii", total: "Maallaqa gale", amount: "Hanga (birrii)", method: "Akkaataa kaffaltii", reference: "Lakkoofsa daddabarsaa", forWhat: "Kan", by: "Kan fudhate", sum: "Ida'ama", download: "Herregduuf (Excel)" },
};
export const moneyBookStrings = (lang: string): Words => WORDS[lang as EthLang] ?? WORDS.en;

const cents = (n: number) => Math.round(n * 100);
const sum = (list: readonly BookPayment[]) => list.reduce((s, p) => s + cents(p.amount), 0) / 100;

/** Two sheets: the days and the payments. A day is there when money moved or one of the `columns` has something for it. */
export function moneyBook(lang: string, payments: readonly BookPayment[], methodName: (key: string) => string, columns: readonly BookColumn[] = []): { name: string; rows: Cell[][] }[] {
  const w = moneyBookStrings(lang);
  const eth = (day: string) => formatEthDay(day, (lang in WORDS ? lang : "en") as EthLang, false);
  // Cash first: that is what is counted in the drawer.
  const methods = [...new Set(payments.map((p) => p.method))].sort((a, b) => Number(b === "cash") - Number(a === "cash") || a.localeCompare(b));
  const byDay = new Map<string, BookPayment[]>();
  for (const p of payments) byDay.set(p.day, [...(byDay.get(p.day) ?? []), p]);
  const days = [...new Set([...byDay.keys(), ...columns.flatMap((c) => [...c.values].filter(([, v]) => v !== 0).map(([day]) => day))])].sort();
  const money = (list: readonly BookPayment[]): Cell[] => [list.length, sum(list), ...methods.map((m) => sum(list.filter((p) => p.method === m)))];
  const ordered = [...payments].sort((a, b) => a.day.localeCompare(b.day) || a.clock.localeCompare(b.clock));
  return [
    {
      name: w.days,
      rows: [
        [w.date, w.ethDate, ...columns.map((c) => c.title), w.number, w.total, ...methods.map(methodName)],
        ...days.map((day): Cell[] => [day, eth(day), ...columns.map((c) => c.values.get(day) ?? 0), ...money(byDay.get(day) ?? [])]),
        [w.sum, null, ...columns.map((c) => days.reduce((s, d) => s + cents(c.values.get(d) ?? 0), 0) / 100), ...money(payments)],
      ],
    },
    {
      name: w.payments,
      rows: [
        [w.date, w.ethDate, w.time, w.amount, w.method, w.reference, w.forWhat, w.by],
        ...ordered.map((p): Cell[] => [p.day, eth(p.day), p.clock, p.amount, methodName(p.method), p.reference, p.forWhat, p.by]),
      ],
    },
  ];
}

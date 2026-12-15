/**
 * The job invoice as a plain-text message the garage sends from its own phone (SMS app or
 * Telegram) when the customer is not at the counter. Labels and amounts arrive already
 * translated and formatted, so this only decides layout and length.
 */

export type InvoiceMessageLine = { name: string; qty?: number; amount: string };

export type InvoiceMessageInput = {
  garage: string;
  title: string; // "Job invoice No. 12"
  date: string;
  vehicle: string; // "Car: AA 3-B12345 Toyota Vitz"
  odometer?: string | null; // "Odometer: 120,000 km"
  partsLabel: string;
  labourLabel: string;
  parts: readonly InvoiceMessageLine[];
  labour: readonly InvoiceMessageLine[];
  totals: readonly { label: string; amount: string }[];
  /** "{count} more lines on the paper invoice" with the count filled in by the caller's formatter. */
  moreLines: (count: number) => string;
  footer?: string | null;
};

/** Item lines shown before the rest is summarised, so an SMS stays a few parts long. */
export const MAX_MESSAGE_LINES = 10;

function itemLine(line: InvoiceMessageLine): string {
  const name = line.name.replace(/\s+/g, " ").trim();
  return line.qty && line.qty !== 1 ? `- ${name} ×${line.qty}: ${line.amount}` : `- ${name}: ${line.amount}`;
}

export function buildInvoiceMessage(input: InvoiceMessageInput, maxLines = MAX_MESSAGE_LINES): string {
  const out: string[] = [input.garage, `${input.title} · ${input.date}`, input.vehicle];
  if (input.odometer) out.push(input.odometer);

  let budget = Math.max(0, maxLines);
  let hidden = 0;
  const section = (label: string, lines: readonly InvoiceMessageLine[]) => {
    if (!lines.length) return;
    const shown = lines.slice(0, budget);
    hidden += lines.length - shown.length;
    budget -= shown.length;
    if (!shown.length) return;
    out.push("", `${label}:`, ...shown.map(itemLine));
  };
  section(input.partsLabel, input.parts);
  section(input.labourLabel, input.labour);
  if (hidden > 0) out.push(input.moreLines(hidden));

  out.push("", ...input.totals.map((t) => `${t.label}: ${t.amount}`));
  if (input.footer?.trim()) out.push("", input.footer.trim());
  return out.join("\n");
}

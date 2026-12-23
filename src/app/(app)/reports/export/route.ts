import { addisToday, parseReportRange, reportRangeDates } from "@/lib/report-range";
import { dailyReport } from "@/server/dal/garage";
import { dailyCorrections } from "@/server/dal/money-fixes";
import { getSession } from "@/server/dal/session";

export async function GET(request: Request) {
  const { profile } = await getSession();
  if (profile.role === "staff") return new Response("Forbidden", { status: 403 });

  const range = parseReportRange(new URL(request.url).searchParams.get("range"));
  const { from, to } = reportRangeDates(range, addisToday());
  const [rows, corrections] = await Promise.all([dailyReport(from, to), dailyCorrections(from, to)]);
  const corrected = new Map(corrections.map((c) => [c.day, c]));

  // Every value is a date or a number from the report, so nothing needs quoting.
  const lines = [
    "date,jobs_delivered,labour,parts,collected,discounts,payments_taken_back",
    ...rows.map((d) => [d.day, d.jobsDelivered, d.labour.toFixed(2), d.parts.toFixed(2), d.collected.toFixed(2), (corrected.get(d.day)?.discounts ?? 0).toFixed(2), (corrected.get(d.day)?.cancelled ?? 0).toFixed(2)].join(",")),
  ];
  return new Response(`${lines.join("\r\n")}\r\n`, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="garage-report-${from}-to-${to}.csv"`,
    },
  });
}

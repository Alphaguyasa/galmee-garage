"use client";

import { useMemo } from "react";
import { useTranslations } from "next-intl";
import { ExportCsvButton } from "@/components/galmee/export-csv-button";
import { ReportScreen } from "@/components/galmee/report-screen";
import { createReportFetcher, type ReportRow } from "@/lib/galmee/report";
import { closedJobRow, GARAGE_REPORTS, jobPaymentRow, partMarginRow, runnerClient, sortForReview, SOURCES, topPartRows, topWorkRows, type SourceRunner } from "@/lib/garage-reports";
import { readPages } from "@/lib/read-pages";
import { createClient } from "@/lib/supabase/client";

const fail = (message: string) => ({ data: null, error: { message } });

/** Most lines read for one report. */
const LINE_CAP = 100_000;

/** Turns a runner that throws into the kit's data-or-error answer; a report without a period is refused. */
function guarded(run: (range: { from: string; to: string }, limit: number) => Promise<ReportRow[]>): SourceRunner {
  return async (range, limit) => {
    if (!range) return fail("range_required");
    try {
      return { data: await run(range, limit), error: null };
    } catch (e) {
      return fail(e instanceof Error ? e.message : "report_failed");
    }
  };
}

/**
 * Jobs closed, money taken on jobs and the parts margin review over the Galmee period picker. Rows come straight from
 * Supabase with the user's session (RLS keeps them to this garage); offline, the last loaded
 * copy shows with a "saved copy" badge.
 */
export function JobReportsView({ lang, today, business }: { lang: string; today: string; business: string }) {
  const tj = useTranslations("job");
  const tm = useTranslations("margin");
  const fetcher = useMemo(() => {
    const supabase = createClient();
    const runners: Record<string, SourceRunner> = {
      [SOURCES.closed]: guarded(async (range, limit) => {
        const { rows } = await readPages(
          (a, b) =>
            supabase
              .from("gr_job_cards")
              .select("id, job_no, delivered_at, parts_total, labour_total, total, balance, gr_vehicles(plate), customers(name), gr_mechanics(name)")
              .eq("status", "delivered")
              .gte("delivered_at", range.from).lt("delivered_at", range.to)
              .order("delivered_at").order("id").range(a, b),
          limit,
        );
        return rows.map((r) => closedJobRow({ ...r, delivered_at: r.delivered_at ?? "" }));
      }),
      [SOURCES.payments]: guarded(async (range, limit) => {
        const { rows } = await readPages(
          (a, b) =>
            supabase
              .from("gr_job_payments")
              .select("id, created_at, amount, method, gr_job_cards(job_no, gr_vehicles(plate))")
              .gte("created_at", range.from).lt("created_at", range.to)
              .order("created_at").order("id").range(a, b),
          limit,
        );
        return rows.map((r) => jobPaymentRow(r, (m) => (tj.has(`methods.${m}`) ? tj(`methods.${m}`) : m)));
      }),
      [SOURCES.margin]: guarded(async (range, limit) => {
        const { rows } = await readPages(
          (a, b) =>
            supabase
              .from("gr_job_parts")
              .select("id, created_at, qty, unit_price, line_total, unit_cost, items(name_en, name_am, name_om, cost), gr_job_cards!inner(job_no, status, gr_vehicles(plate))")
              .is("reversed_at", null)
              .neq("gr_job_cards.status", "cancelled")
              .gte("created_at", range.from).lt("created_at", range.to)
              .order("created_at").order("id").range(a, b),
          limit,
        );
        const level = { loss: tm("levelLoss"), thin: tm("levelThin"), unknown: tm("levelNoCost"), ok: tm("levelOk") };
        return sortForReview(rows.map((r) => partMarginRow(r, lang, (l) => level[l])));
      }),
      // The next two add lines up, so every line of the period is read; the kit's row cap applies to the result.
      [SOURCES.top]: guarded(async (range, limit) => {
        const { rows } = await readPages(
          (a, b) =>
            supabase
              .from("gr_job_parts")
              .select("item_id, qty, line_total, job_id, items(name_en, name_am, name_om), gr_job_cards!inner(status)")
              .is("reversed_at", null)
              .neq("gr_job_cards.status", "cancelled")
              .gte("created_at", range.from).lt("created_at", range.to)
              .order("id").range(a, b),
          LINE_CAP,
        );
        return topPartRows(rows, lang).slice(0, limit);
      }),
      [SOURCES.work]: guarded(async (range, limit) => {
        const { rows } = await readPages(
          (a, b) =>
            supabase
              .from("gr_job_labour")
              .select("description, amount, gr_job_cards!inner(status)")
              .is("reversed_at", null)
              .neq("gr_job_cards.status", "cancelled")
              .gte("created_at", range.from).lt("created_at", range.to)
              .order("id").range(a, b),
          LINE_CAP,
        );
        return topWorkRows(rows).slice(0, limit);
      }),
    };
    return createReportFetcher(runnerClient(runners));
  }, [tj, tm, lang]);

  return (
    <ReportScreen
      business={business}
      defs={GARAGE_REPORTS}
      lang={lang}
      today={today}
      fetcher={fetcher}
      actions={({ def, period, rows }) => <ExportCsvButton def={def} period={period} rows={rows} lang={lang} filenameBase="galmee-garage" />}
    />
  );
}

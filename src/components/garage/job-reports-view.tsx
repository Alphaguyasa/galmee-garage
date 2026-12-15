"use client";

import { useMemo } from "react";
import { useTranslations } from "next-intl";
import { ExportCsvButton } from "@/components/galmee/export-csv-button";
import { ReportScreen } from "@/components/galmee/report-screen";
import { createReportFetcher } from "@/lib/galmee/report";
import { closedJobRow, GARAGE_REPORTS, jobPaymentRow, partMarginRow, runnerClient, sortForReview, SOURCES, topPartRows, topWorkRows, type SourceRunner } from "@/lib/garage-reports";
import { createClient } from "@/lib/supabase/client";

const fail = (message: string) => ({ data: null, error: { message } });

/**
 * Jobs closed, money taken on jobs and the parts margin review over the Galmee period picker. Rows come straight from
 * Supabase with the user's session (RLS keeps them to this garage); offline, the last loaded
 * copy shows with a "saved copy" badge.
 */
export function JobReportsView({ lang, today }: { lang: string; today: string }) {
  const tj = useTranslations("job");
  const tm = useTranslations("margin");
  const fetcher = useMemo(() => {
    const supabase = createClient();
    const runners: Record<string, SourceRunner> = {
      [SOURCES.closed]: async (range, limit) => {
        if (!range) return fail("range_required");
        const { data, error } = await supabase
          .from("gr_job_cards")
          .select("id, job_no, delivered_at, parts_total, labour_total, total, balance, gr_vehicles(plate), customers(name), gr_mechanics(name)")
          .eq("status", "delivered")
          .gte("delivered_at", range.from)
          .lt("delivered_at", range.to)
          .order("delivered_at")
          .limit(limit);
        return error ? fail(error.message) : { data: data.map((r) => closedJobRow({ ...r, delivered_at: r.delivered_at ?? "" })), error: null };
      },
      [SOURCES.payments]: async (range, limit) => {
        if (!range) return fail("range_required");
        const { data, error } = await supabase
          .from("gr_job_payments")
          .select("id, created_at, amount, method, gr_job_cards(job_no, gr_vehicles(plate))")
          .gte("created_at", range.from)
          .lt("created_at", range.to)
          .order("created_at")
          .limit(limit);
        return error
          ? fail(error.message)
          : { data: data.map((r) => jobPaymentRow(r, (m) => (tj.has(`methods.${m}`) ? tj(`methods.${m}`) : m))), error: null };
      },
      [SOURCES.margin]: async (range, limit) => {
        if (!range) return fail("range_required");
        const { data, error } = await supabase
          .from("gr_job_parts")
          .select("id, created_at, qty, unit_price, line_total, items(name_en, name_am, name_om, cost), gr_job_cards!inner(job_no, status, gr_vehicles(plate))")
          .is("reversed_at", null)
          .neq("gr_job_cards.status", "cancelled")
          .gte("created_at", range.from)
          .lt("created_at", range.to)
          .order("created_at")
          .limit(limit);
        if (error) return fail(error.message);
        const level = { loss: tm("levelLoss"), thin: tm("levelThin"), unknown: tm("levelNoCost"), ok: tm("levelOk") };
        const rows = sortForReview(data.map((r) => partMarginRow(r, lang, (l) => level[l])));
        return { data: rows, error: null };
      },
      [SOURCES.top]: async (range, limit) => {
        if (!range) return fail("range_required");
        // Lines are added up per part here; the kit's row cap applies to the parts, not the lines.
        const { data, error } = await supabase
          .from("gr_job_parts")
          .select("item_id, qty, line_total, job_id, items(name_en, name_am, name_om), gr_job_cards!inner(status)")
          .is("reversed_at", null)
          .neq("gr_job_cards.status", "cancelled")
          .gte("created_at", range.from)
          .lt("created_at", range.to)
          .limit(20000);
        return error ? fail(error.message) : { data: topPartRows(data, lang).slice(0, limit), error: null };
      },
      [SOURCES.work]: async (range, limit) => {
        if (!range) return fail("range_required");
        const { data, error } = await supabase
          .from("gr_job_labour")
          .select("description, amount, gr_job_cards!inner(status)")
          .is("reversed_at", null)
          .neq("gr_job_cards.status", "cancelled")
          .gte("created_at", range.from)
          .lt("created_at", range.to)
          .limit(20000);
        return error ? fail(error.message) : { data: topWorkRows(data).slice(0, limit), error: null };
      },
    };
    return createReportFetcher(runnerClient(runners));
  }, [tj, tm, lang]);

  return (
    <ReportScreen
      defs={GARAGE_REPORTS}
      lang={lang}
      today={today}
      fetcher={fetcher}
      actions={({ def, period, rows }) => <ExportCsvButton def={def} period={period} rows={rows} lang={lang} filenameBase="galmee-garage" />}
    />
  );
}

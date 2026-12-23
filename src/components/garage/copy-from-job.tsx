import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { LikeJob } from "@/server/dal/garage";

/**
 * Take the parts and work of any other job: by its number, or one of the last jobs on cars of the same model. The
 * lines then show ticked on this page and go on with one step, like those of the last visit.
 */
export async function CopyFromJob({ jobId, like, suggestions, problem }: { jobId: string; like: string; suggestions: readonly LikeJob[]; problem: "none" | "notFound" | "nothing" }) {
  const t = await getTranslations("repeat");
  const tJobs = await getTranslations("jobs");
  return (
    <details className="rounded-md border bg-card p-3 md:max-w-xl" open={problem !== "none"}>
      <summary className="flex min-h-10 cursor-pointer items-center font-semibold">{t("fromJob")}</summary>
      <form action={`/jobs/${jobId}`} className="grid gap-3 pt-1">
        <p className="text-sm text-muted-foreground">{t("fromJobHint")}</p>
        <div className="flex items-end gap-2">
          <div className="grid min-w-0 flex-1 gap-2">
            <Label htmlFor="like">{t("jobNo")}</Label>
            <Input id="like" name="like" inputMode="numeric" pattern="[0-9]{1,9}" autoComplete="off" defaultValue={like} required className="num" aria-describedby={problem === "none" ? undefined : "like-problem"} />
          </div>
          <Button type="submit" size="lg" variant="outline">{t("look")}</Button>
        </div>
        {problem === "none" ? null : <p id="like-problem" role="alert" className="text-sm text-destructive">{t(problem)}</p>}
      </form>
      {suggestions.length > 0 ? (
        <div className="grid gap-1 pt-3">
          <p className="text-sm font-semibold">{t("sameModel")}</p>
          <ul>
            {suggestions.map((s) => (
              <li key={s.id} className="border-t">
                <Link href={`/jobs/${jobId}?like=${s.jobNo}`} prefetch={false} scroll={false} className="grid min-h-12 content-center gap-0.5 py-2">
                  <span className="num text-sm font-medium text-primary underline underline-offset-4">{tJobs("jobNo", { no: s.jobNo })} · {s.plate}</span>
                  <span className="text-sm break-words text-muted-foreground">{s.complaint}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </details>
  );
}

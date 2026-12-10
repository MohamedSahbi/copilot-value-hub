import type { ReactNode } from "react";
import { Download } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { MIN_MERGED_PRS, type ReviewAndSize } from "@/data/delivery";
import { HowCalculated } from "@/features/shared";

// "Time to first review, with PR size" (OUT-03, OUT-04) from the delivery file (O1, ADR-0050, ADR-0051), shared by
// the team board and the project board so both read and word it the same way.

export const DELIVERY_TITLE = "Time to first review, with PR size";

function day(iso: string): string {
  const d = new Date(`${iso}T00:00:00Z`);
  return Number.isNaN(d.getTime()) ? iso : d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
}
const hours = (h: number) => (h < 10 ? `${Math.round(h * 10) / 10}` : `${Math.round(h)}`) + (h === 1 ? " hour" : " hours");
const lines = (n: number) => `${Math.round(n)} ${Math.round(n) === 1 ? "line" : "lines"}`;
const sunday = (monday: string) => new Date(Date.parse(`${monday}T00:00:00Z`) + 6 * 86_400_000).toISOString().slice(0, 10);
const KIT = `${import.meta.env.BASE_URL}delivery-kit/`;

/**
 * Where the delivery file comes from: the kit's files, offered on the tile it fills (consistency rule, 9 Dec).
 * `load` says where to load it; `byRepo` asks for one row per repository, which a project needs.
 */
export function GetDeliveryFile({ load, byRepo = false }: { load: ReactNode; byRepo?: boolean }) {
  const file = (href: string, label: string) => (
    <a href={`${KIT}${href}`} download className="inline-flex items-center gap-1 underline underline-offset-4 hover:text-foreground"><Download className="size-3" aria-hidden="true" />{label}</a>
  );
  return (
    <div className="space-y-3 text-sm" data-testid="delivery-kit">
      <p className="font-medium">Make the delivery file with your AI agent (GitHub Copilot or Claude Code)</p>
      <ol className="list-decimal space-y-2 pl-5">
        <li>
          <Button asChild variant="outline" size="sm"><a href={`${KIT}delivery-data.zip`} download><Download aria-hidden="true" />Download the kit</a></Button>
          <span className="mt-1 block">Unzip it into your skills folder:</span>
          <code className="mt-1 block w-fit rounded bg-muted px-2 py-1 font-mono text-xs">unzip ~/Downloads/delivery-data.zip -d ~/.copilot/skills/</code>
          <span className="mt-1 block text-xs text-muted-foreground">For Claude Code: <code>~/.claude/skills/</code></span>
        </li>
        <li>
          {byRepo ? `Ask your agent: "make my delivery file, one row per repository". ` : `Ask your agent: "make my delivery file". `}
          It asks where your code is and which team owns what, then counts on your computer with your own sign-in. Other ways to ask, tips and answers to common questions are in the kit's README.
        </li>
        <li>{load} It holds counts per team and week, no names.</li>
      </ol>
      <p className="text-xs text-muted-foreground">
        {`No agent? Fill the `}{file("delivery-template.csv", "delivery file template")}{byRepo ? " by hand, one row per repository and week, with the repository in repo_key." : " by hand, one row per team and week."}
      </p>
    </div>
  );
}

/**
 * The tile's body: the numbers, or why they don't show, and how they are worked out. `who` is "team" or "project".
 * `load` is passed to `GetDeliveryFile`.
 */
export function DeliveryReview({ r, who, load, byRepo = false }: { r: ReviewAndSize | null; who: "team" | "project"; load: ReactNode; byRepo?: boolean }) {
  const kit = <GetDeliveryFile load={load} byRepo={byRepo} />;
  return (
    <>
      {!r ? <><p className="text-sm font-medium">{who === "team" ? "No delivery data for this team yet." : "No delivery data for this project's repositories yet."}</p>{kit}</>
        : r.missing.length ? (
          <div className="space-y-2" data-testid="delivery-incomplete">
            <p className="text-sm"><span className="font-medium">Not enough data.</span> {`No delivery data in these 4 weeks for ${r.missing.join(", ")}. The teams in this row show together or not at all, so no small team can be picked out. Load a delivery file that covers every team in the row.`}</p>
            {kit}
          </div>
        ) : (
        <>
          <p className="text-sm text-muted-foreground">{`4 weeks, ${day(r.from)} to ${day(sunday(r.to))}: ${r.prs === null ? "no merged PR count in the file" : `${r.prs} merged ${r.prs === 1 ? "PR" : "PRs"}`}.`}</p>
          <dl className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1" data-testid="first-review">
              <dt className="text-sm font-medium">Time to first review</dt>
              {r.review ? (
                <dd><span className="text-2xl font-semibold tracking-tight">{hours(r.review.median)}</span> <span className="text-sm">median</span>
                  {r.review.p90 !== null && <span className="block text-sm text-muted-foreground">{`1 PR in 10 waits ${hours(r.review.p90)} or more (p90).`}</span>}</dd>
              ) : r.fewPrs ? (
                <dd className="text-sm"><span className="font-medium">Not enough data.</span> {`Fewer than ${MIN_MERGED_PRS} merged PRs in the 4 weeks: a median of so few says little.`}</dd>
              ) : <dd className="text-sm">No review times in the file.</dd>}
            </div>
            <div className="space-y-1" data-testid="pr-size">
              <dt className="text-sm font-medium">PR size <Badge variant="outline" className="ml-1 align-middle">Solid</Badge></dt>
              {r.size ? (
                <dd><span className="text-2xl font-semibold tracking-tight">{lines(r.size.median)}</span> <span className="text-sm">changed, median</span>
                  {r.size.p90 !== null && <span className="block text-sm text-muted-foreground">{`1 PR in 10 changes ${lines(r.size.p90)} or more (p90).`}</span>}</dd>
              ) : <dd className="text-sm">No PR sizes in the file.</dd>}
            </div>
          </dl>
        </>
      )}
      <HowCalculated>
        <li>{who === "team"
          ? "The latest 4 weeks of the team's rows in the delivery file. Each number is the median of the weekly values: the typical week."
          : "The latest 4 weeks of the delivery file's rows for the project's repositories (rows with a repo_key). Each number is the median of the weekly values: the typical week."}</li>
        <li>Time to first review counts from when a PR is opened for review until someone other than its author first reviews it: on GitHub, a submitted review; on Azure DevOps, a comment or a vote. Bots don't count on GitHub.</li>
        <li>PR size is lines added plus lines deleted.</li>
        <li>{`Review times show from ${MIN_MERGED_PRS} merged PRs in the 4 weeks.`}</li>
        {r && <li>{kit}</li>}
      </HowCalculated>
    </>
  );
}

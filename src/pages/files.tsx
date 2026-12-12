import { Suspense, lazy, useEffect } from "react";
import { BoardLinks, DemoBar, PageHeader } from "@/features/board-frame";
import { useHub } from "@/features/hub-context";
import { withUsageFile } from "@/data/with-usage";
import { addDemo, hasDemo, isSample, removeDemo } from "@/data/demo";
import { LoadingState } from "@/components/states";
import { countPage, track } from "@/lib/stats";

// The file readers (zod) load when this page first opens, so the boards don't wait for them.
const DataView = lazy(() => import("@/features/data-view").then((m) => ({ default: m.DataView })));
const SplitMetrics = lazy(() => import("@/features/split-metrics").then((m) => ({ default: m.SplitMetrics })));

/**
 * Files & data (B5c): every file this tab holds, loaded and saved in one place. It was a tab of `/explore`;
 * the split of the company usage export ("Split metrics") is its last card.
 */
export function FilesPage() {
  const { state, commit } = useHub();
  useEffect(() => { countPage("data"); }, []);
  const demo = hasDemo(state);
  // Profiles people shared, not the built-in sample: a view switch after these are loaded needs a confirm (ADR-0010).
  const realProfiles = state.records.filter((r) => !isSample(r)).length;
  return (
    <div className="mx-auto w-full max-w-5xl space-y-6 px-4 py-8 sm:px-6">
      <PageHeader audience="For everyone who loads or shares files" title="Files & data"
        intro="Every file this tab holds, and what the boards read from it. Nothing leaves this browser." />
      {demo && <DemoBar what="teams, people, usage and costs" onLeave={() => commit(removeDemo)} />}
      <Suspense fallback={<LoadingState />}>
        <DataView state={state} commit={commit} realProfiles={realProfiles} onDemo={() => { commit(addDemo); track("demo-opened"); }} />
        <SplitMetrics records={state.records} circleName={state.settings.circleName} onLoad={(m, activity, entry) => {
          let based: string[] = [];
          const ok = commit((cur) => {
            // The slice goes through the same adapter and baselines as any usage export (ADR-0042).
            const { next, baselinesSet } = withUsageFile(cur, m, activity, entry);
            based = baselinesSet;
            return next;
          });
          return ok ? based : null;
        }} />
      </Suspense>
      <BoardLinks current="files" />
    </div>
  );
}

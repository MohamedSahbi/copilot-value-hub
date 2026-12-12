import { Suspense, lazy, useEffect } from "react";
import { BoardLinks, DemoBar, PageHeader } from "@/features/board-frame";
import { useHub } from "@/features/hub-context";
import { hasDemo, isSample, removeDemo } from "@/data/demo";
import { LoadingState } from "@/components/states";
import { countPage } from "@/lib/stats";

const SettingsView = lazy(() => import("@/features/settings-view").then((m) => ({ default: m.SettingsView })));

/** Settings (B5c): set up a Circle, what a lead sees, and what this browser keeps. It was a tab of `/explore`. */
export function SettingsPage() {
  const { state, commit } = useHub();
  useEffect(() => { countPage("settings"); }, []);
  const realProfiles = state.records.filter((r) => !isSample(r)).length;
  return (
    <div className="mx-auto w-full max-w-5xl space-y-6 px-4 py-8 sm:px-6">
      <PageHeader audience="For leads who run a Circle, and everyone on this device" title="Settings"
        intro="Your Circle, what you see, and what this browser keeps." />
      {hasDemo(state) && <DemoBar what="teams and people" onLeave={() => commit(removeDemo)} />}
      <Suspense fallback={<LoadingState />}>
        <SettingsView settings={state.settings} profileCount={realProfiles} records={state.records} onChange={(s) => commit((cur) => ({ ...cur, settings: s }))} />
      </Suspense>
      <BoardLinks current="settings" />
    </div>
  );
}

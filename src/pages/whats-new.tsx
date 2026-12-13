import { useEffect } from "react";
import { Link } from "react-router-dom";
import { MessageSquarePlus } from "lucide-react";
import changelog from "../../CHANGELOG.md?raw";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { groupChanges, parseChangelog } from "@/data/changelog";
import { ROADMAP, STAGE_LABELS, type RoadmapStage } from "@/data/roadmap";
import { REPO_PUBLIC, REPO_URL, VERSION, feedbackLink, oldVersionUrl, pullUrl, releaseUrl } from "@/lib/about";
import { countPage, track } from "@/lib/stats";

// Read once at build time: CHANGELOG.md is part of the release it describes (ADR-0030).
const RELEASES = parseChangelog(changelog);
const STAGES: RoadmapStage[] = ["now", "next", "later"];
const OLD_VERSION = oldVersionUrl();
const FEEDBACK = feedbackLink(VERSION);

function OutLink({ href, children, className }: { href: string; children: string; className?: string }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className={className ?? "underline underline-offset-4 hover:text-foreground"}>
      {children}<span className="sr-only"> (opens in a new tab)</span>
    </a>
  );
}

function formatDate(iso: string): string {
  const d = new Date(`${iso}T00:00:00Z`);
  return Number.isNaN(d.getTime()) ? iso : d.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
}

/**
 * What's new: the release history (from CHANGELOG.md), what is coming next, and a way to send feedback.
 * Opened from the footer in a new tab, so what is loaded in the app's tab stays there (ADR-0022).
 */
export function WhatsNewPage() {
  useEffect(() => { countPage("whats-new"); }, []);
  return (
    <div className="mx-auto w-full max-w-4xl space-y-10 px-4 py-8 sm:px-6">
      <div className="space-y-2">
        <h1 className="text-2xl font-semibold tracking-tight">What's new</h1>
        <p className="text-sm text-muted-foreground">
          What changed in each version, what is coming next, and how to tell us what you think. You are on version {VERSION}.{" "}
          <Link to="/" className="underline underline-offset-4 hover:text-foreground">Open the app</Link>
        </p>
        {OLD_VERSION && (
          <p className="text-sm text-muted-foreground">
            Want to compare? <OutLink href={OLD_VERSION}>Open the old version</OutLink> (the version before the beta). It stays until the beta feedback is in.
          </p>
        )}
      </div>

      {FEEDBACK && (
        <section aria-labelledby="feedback" className="space-y-3 rounded-lg border bg-muted/40 p-4">
          <h2 id="feedback" className="text-lg font-semibold tracking-tight">Send feedback</h2>
          <p className="text-sm">
            {REPO_PUBLIC
              ? "An idea, something that doesn't work, or a question? It opens a short form on GitHub (you need a free GitHub account). Your version is filled in for you."
              : `An idea, something that doesn't work, or a question? It opens a short form; only the maintainer reads the answers. Your version is ${VERSION}.`}
          </p>
          <p className="text-sm text-muted-foreground">
            {REPO_PUBLIC ? "Issues on GitHub are public: d" : "D"}on't paste names, handles, team or company names, or numbers from your files.
          </p>
          <Button asChild>
            <a href={FEEDBACK} target="_blank" rel="noopener noreferrer" onClick={() => track("feedback-opened")}>
              <MessageSquarePlus aria-hidden="true" />{REPO_PUBLIC ? "Send feedback on GitHub" : "Send feedback"}<span className="sr-only"> (opens in a new tab)</span>
            </a>
          </Button>
        </section>
      )}

      <section aria-labelledby="coming-next" className="space-y-4">
        <div className="space-y-1">
          <h2 id="coming-next" className="text-lg font-semibold tracking-tight">Coming next</h2>
          <p className="text-sm text-muted-foreground">Plans, not promises: the order can change with your feedback.</p>
        </div>
        {STAGES.map((stage) => {
          const items = ROADMAP.filter((i) => i.stage === stage);
          if (!items.length) return null;
          return (
            <div key={stage} className="space-y-2">
              <h3 className="text-sm font-semibold">{STAGE_LABELS[stage].title} <span className="font-normal text-muted-foreground">· {STAGE_LABELS[stage].hint}</span></h3>
              <ul className="space-y-2">
                {items.map((i) => (
                  <li key={i.title} className="rounded-lg border p-3 text-sm">
                    <p className="font-medium">{i.title}</p>
                    <p className="text-muted-foreground">{i.detail}</p>
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </section>

      <section aria-labelledby="release-history" className="space-y-4">
        <div className="space-y-1">
          <h2 id="release-history" className="text-lg font-semibold tracking-tight">Release history</h2>
          <p className="text-sm text-muted-foreground">
            What was added, changed, removed and fixed in each version, newest first.{REPO_PUBLIC && <>{" "}<OutLink href={`${REPO_URL}/releases`}>All releases on GitHub</OutLink></>}
          </p>
        </div>
        {RELEASES.length === 0 && <p className="text-sm">No releases yet.</p>}
        {RELEASES.map((r) => (
          <article key={r.version} aria-labelledby={`v-${r.version}`} className="space-y-3 rounded-lg border p-4">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <h3 id={`v-${r.version}`} className="font-semibold">Version {r.version}</h3>
              {r.version === VERSION && <Badge variant="outline">You are here</Badge>}
              {r.date && <span className="text-xs text-muted-foreground"><time dateTime={r.date}>{formatDate(r.date)}</time></span>}
              {REPO_PUBLIC && (
                <OutLink href={releaseUrl(r.version)} className="ml-auto text-xs text-muted-foreground underline underline-offset-4 hover:text-foreground">
                  Release notes
                </OutLink>
              )}
            </div>
            {r.changes.length === 0 && <p className="text-sm text-muted-foreground">Small fixes and upkeep, nothing you will notice.</p>}
            {groupChanges(r.changes).map((g) => (
              <div key={g.kind} className="space-y-1">
                <h4 className="text-xs font-semibold text-muted-foreground">{g.label}</h4>
                <ul className="list-disc space-y-1 pl-5 text-sm">
                  {g.items.map((c, n) => (
                    <li key={n}>
                      {c.text}
                      {REPO_PUBLIC && c.pr !== undefined && <>{" "}<span className="text-xs text-muted-foreground">(<OutLink href={pullUrl(c.pr)}>{`#${c.pr}`}</OutLink>)</span></>}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </article>
        ))}
      </section>
    </div>
  );
}

export default WhatsNewPage;

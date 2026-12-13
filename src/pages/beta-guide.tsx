import { useEffect } from "react";
import { Link } from "react-router-dom";
import { MessageSquarePlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { VERSION, feedbackUrl, oldVersionUrl } from "@/lib/about";
import { countPage, track } from "@/lib/stats";

// The one-page tester guide for the beta (plan row BETA): demo first, then your own files, which file each board
// takes, the old version to compare, and how to send feedback. The Beta label in the header opens it.

const OLD_VERSION = oldVersionUrl();
const FEEDBACK = feedbackUrl(VERSION);

/** Each board, who it is for, and the files it takes, in the words the boards and Files & data use. */
const BOARDS = [
  { to: "/me", title: "Where am I with AI?", who: "Developers", files: "Your answers on the page, your AI Fluency file, and the GitHub usage export (an org admin or your lead can give you a file with only your rows)." },
  { to: "/team", title: "How is my team doing?", who: "Team leads", files: "Your team's profile files or a team pack, the GitHub usage export, and the delivery file (CSV) for review times." },
  { to: "/value", title: "Is AI paying off?", who: "VPs and directors", files: "Profiles, the GitHub usage export and the delivery file (CSV). Costs are typed on the page." },
  { to: "/project", title: "How is AI helping my project?", who: "Project leads", files: "The GitHub repository report (NDJSON), or the delivery file with one row per repository, and the GitHub usage export." },
] as const;

function OutLink({ href, children }: { href: string; children: string }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4 hover:text-foreground">
      {children}<span className="sr-only"> (opens in a new tab)</span>
    </a>
  );
}

export function BetaGuidePage() {
  useEffect(() => { countPage("beta-guide"); }, []);
  return (
    <div className="mx-auto w-full max-w-4xl space-y-8 px-4 py-8 sm:px-6">
      <div className="space-y-2">
        <h1 className="text-2xl font-semibold tracking-tight">Testing the beta</h1>
        <p className="text-sm text-muted-foreground">
          {`Thank you for trying Copilot Value Hub ${VERSION}. It is an early version: numbers and words may still change, and your feedback decides what changes. About 20 minutes is enough.`}
        </p>
      </div>

      <section aria-labelledby="step-demo" className="space-y-2">
        <h2 id="step-demo" className="text-lg font-semibold tracking-tight">1. Try the demo first</h2>
        <p className="text-sm">
          Open the board for your role below and choose <span className="font-medium">Try the demo</span>. It fills the board with invented teams, so you see every number before you load anything. For each number, ask yourself: do I know what it means and what to do with it? <span className="font-medium">Leave the demo</span> takes it out again.
        </p>
      </section>

      <section aria-labelledby="step-files" className="space-y-3">
        <h2 id="step-files" className="text-lg font-semibold tracking-tight">2. Then your own files</h2>
        <p className="text-sm">
          Load files on the board itself, or in <Link to="/files" className="underline underline-offset-4 hover:text-foreground">Files & data</Link>, which lists every file the app takes. Files stay in this browser tab: nothing is uploaded, and closing the tab forgets them.
        </p>
        <ul className="grid gap-3 sm:grid-cols-2">
          {BOARDS.map((b) => (
            <li key={b.to} className="space-y-1 rounded-lg border p-3 text-sm">
              <p><Link to={b.to} className="font-medium underline underline-offset-4 hover:text-foreground">{b.title}</Link> <span className="text-muted-foreground">· {b.who}</span></p>
              <p className="text-muted-foreground">{b.files}</p>
            </li>
          ))}
        </ul>
        <p className="text-sm text-muted-foreground">
          No delivery file yet? The team board offers the delivery kit: your AI agent makes the file on your computer, with your own sign-in.
        </p>
      </section>

      <section aria-labelledby="step-compare" className="space-y-2">
        <h2 id="step-compare" className="text-lg font-semibold tracking-tight">3. Compare with the old version</h2>
        <p className="text-sm">
          {OLD_VERSION ? <><OutLink href={OLD_VERSION}>The old version</OutLink>{" (the version before the beta) stays until the beta feedback is in. "}</> : "The old version (the version before the beta) is on the public site until the beta feedback is in. "}
          Both run in this browser, so they share what it keeps: your handle and your preferences, such as Circle settings and the theme. A change in one shows in the other. Loaded files are never shared: they stay in their own tab.
        </p>
      </section>

      <section aria-labelledby="step-feedback" className="space-y-3 rounded-lg border bg-muted/40 p-4">
        <h2 id="step-feedback" className="text-lg font-semibold tracking-tight">4. Send feedback</h2>
        <p className="text-sm">
          Most useful: a number or word you didn't understand, a step where you got stuck, and what you expected to see. Say which board.
        </p>
        <p className="text-sm">It opens a short form on GitHub (you need a free GitHub account), with your version filled in.</p>
        <p className="text-sm text-muted-foreground">Issues on GitHub are public: don't include names, handles, team or company names, or numbers from your files.</p>
        <Button asChild>
          <a href={FEEDBACK} target="_blank" rel="noopener noreferrer" onClick={() => track("feedback-opened")}>
            <MessageSquarePlus aria-hidden="true" />Send feedback on GitHub<span className="sr-only"> (opens in a new tab)</span>
          </a>
        </Button>
      </section>
    </div>
  );
}

export default BetaGuidePage;

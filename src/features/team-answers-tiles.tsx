import { useState } from "react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Tile } from "@/features/board-tile";
import type { Count, Median, TeamAnswers } from "@/data/team-answers";

// The `/team` card from "More questions" (B5b, ADR-0057): EXP-01 to EXP-04 as counts, and "Your situation" as context.
// What may show, and from how many people, is decided in src/data/team-answers.ts; these cards only draw it.

const ME = <Link to="/me" className="underline underline-offset-4 hover:text-foreground">Where am I with AI?</Link>;
/** Quotes shown before "Show all", so the card stays the size of the others. */
const FIRST_WORDS = 4;
const of = (c: Count) => `${c.n} of ${c.of}`;
const weekly = (m: Median) => (m.band === "none" ? "None" : `${m.band[0].toUpperCase()}${m.band.slice(1)} a week`);
function day(iso: string): string {
  const d = new Date(`${iso}T00:00:00Z`);
  return Number.isNaN(d.getTime()) ? iso : d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
}

function BigNumber({ name, value, hint, testId }: { name: string; value: string | null; hint: string; testId: string }) {
  return (
    <div className="space-y-1 rounded-md border p-3" data-testid={testId}>
      <p className="text-sm text-muted-foreground">{name}</p>
      <p className={value ? "text-xl font-semibold tracking-tight tabular-nums" : "text-sm font-medium"}>{value ?? "Not enough answers yet"}</p>
      <p className="text-xs text-muted-foreground">{hint}</p>
    </div>
  );
}

/**
 * EXP-01 to EXP-04 as four numbers, then "Your situation": the light month, what would help most, and people's words
 * (Mohamed's mix, 11 Dec: C's big numbers with A's headings). Each part only from 5 people who answered it.
 */
export function HowPeopleFindIt({ a }: { a: TeamAnswers }) {
  const s = a.situation;
  const [all, setAll] = useState(false);
  const words = !s ? [] : all ? s.words : s.words.slice(0, FIRST_WORDS);
  return (
    <Tile id="how-people-find-it" title="How people find it" kpis={["EXP-01", "EXP-02", "EXP-03", "EXP-04"]} label={a.answered ? "Estimated" : undefined}
      intro={<>From "More questions" on each person's own page, {ME} Self-reported: a start for a team talk, not a score.</>}>
      {a.answered < a.needed ? (
        <p className="text-sm" data-testid="answers-few">
          Not enough answers yet: numbers show once {a.needed} people in this team answer the four questions on time saved, experimenting, fixing AI output and learning time in "More questions" ({a.answered} so far), so no one answer stands out. Ask the team to fill them in on {ME}
        </p>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <BigNumber testId="exp-saved" name="Time saved" value={a.saved && weekly(a.saved)} hint={a.saved ? `Median. ${of(a.saved.count)} say they save 1 hour or more.` : "How much time AI saves in a typical week."} />
          <BigNumber testId="exp-safe" name="Safe to experiment" value={a.safe && of(a.safe)} hint={'Answer 4 or 5 out of 5 to "I feel safe to experiment and fail with AI in my team."'} />
          <BigNumber testId="exp-fixing" name="Time fixing AI output" value={a.fixing && of(a.fixing)} hint="Spend 4 hours or more a week reviewing, correcting or managing AI output." />
          <BigNumber testId="exp-learning" name="Time set aside to learn" value={a.learning && weekly(a.learning)} hint={a.learning ? `Median. ${of(a.learning.count)} have no time set aside.` : "Hours a week set aside to learn and practise AI tools."} />
        </div>
      )}
      {s && (
        <div className="grid gap-6 border-t pt-3 md:grid-cols-2" data-testid="their-situation">
          <div className="space-y-3">
            <div className="space-y-1">
              <h3 className="text-sm font-semibold">Their situation</h3>
              <p className="text-sm" data-testid="light-month">
                {s.light ? <><span className="font-semibold">{of(s.light)}</span> had a light month: heavier on admin, leave, or new to the role. Lower numbers from them are expected, not a gap.</>
                  : `Shows once ${a.needed} people say whether last month was typical.`}
              </p>
            </div>
            <div className="space-y-2">
              <h3 className="text-sm font-semibold">What would help most</h3>
              {s.needs.length ? (
                <ul className="space-y-2" data-testid="help-most">
                  {s.needs.map((x) => (
                    <li key={x.label} className="space-y-1">
                      <div className="flex justify-between gap-2 text-sm"><span>{x.label}</span><span className="tabular-nums">{x.n} of {s.needsFrom}</span></div>
                      <div className="h-2 rounded-full bg-muted" aria-hidden="true"><div className="h-2 rounded-full bg-[var(--viz-1)]" style={{ width: `${Math.round((x.n / s.needsFrom) * 100)}%` }} /></div>
                    </li>
                  ))}
                </ul>
              ) : <p className="text-sm text-muted-foreground">Shows once {a.needed} people pick what would help them.</p>}
            </div>
          </div>
          <div className="space-y-2">
            <h3 className="text-sm font-semibold">In their words</h3>
            {words.length ? (
              <>
                <ul className="space-y-2" data-testid="their-words">
                  {words.map((w) => (
                    <li key={`${w.kind}-${w.text}`} className="border-l-2 pl-3 text-sm">
                      <span className="font-medium">{w.kind === "win" ? "Win" : "Frustration"}:</span> "{w.text}"
                    </li>
                  ))}
                </ul>
                {s.words.length > FIRST_WORDS && (
                  <Button variant="link" size="sm" className="h-auto px-0" aria-expanded={all} onClick={() => setAll(!all)}>{all ? "Show fewer" : `Show all ${s.words.length}`}</Button>
                )}
              </>
            ) : <p className="text-sm text-muted-foreground">No one wrote a win or a frustration yet.</p>}
          </div>
        </div>
      )}
      {a.window && (
        <p className="text-xs text-muted-foreground">
          Each person's latest answers, {day(a.window.from)} to {day(a.window.to)}. Each part shows once {a.needed} people answered it; words show without a name or role.
        </p>
      )}
    </Tile>
  );
}

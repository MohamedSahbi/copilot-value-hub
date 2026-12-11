// "More questions" on `/me` (B5a, layout A picked by the owner on 11 Dec): the answers the KPIs need beyond the
// 14 questions, and four about the person's situation, answered in the card itself and kept in the person's own profile file.
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { AGREE, shownFor, type Answers } from "@/data/assessment";
import { MORE_KPI, MORE_QUESTIONS, MORE_REQUIRED, moreAnswers, moreAnsweredCount } from "@/data/more-questions";
import { Tile } from "@/features/board-tile";
import { QuestionInput } from "@/features/question-input";

const SITUATION = MORE_QUESTIONS.filter((q) => q.section === "Your situation");
const SITUATION_TITLE = "Your situation: context for your numbers, not a score";

/** An answer in words: the option's label (or labels), the agree level, the number of hours, or your own words. */
function answerText(id: string, answers: Answers): string {
  const q = MORE_QUESTIONS.find((x) => x.id === id)!;
  const v = answers[id];
  if (Array.isArray(v)) return v.map((x) => q.options?.find((o) => o.value === x)?.label ?? x).join("; ") || "Not answered";
  if (typeof v !== "string" || v === "") return "Not answered";
  if (q.kind === "text") return `"${v}"`;
  if (q.kind === "scale") return AGREE[Number(v) - 1] ?? v;
  const label = q.options?.find((o) => o.value === v)?.label ?? v;
  const exact = id === "d1" && typeof answers.d1x === "string" && answers.d1x ? ` (about ${answers.d1x} hours)` : "";
  return label + exact;
}

/** `answers`: what the person (or the demo's invented developer) answered before. `onSave` is left out in the demo. */
/** `onEditing`: the page shows the form on its own while it is open, like the six questions (B5a PR 2): one green button at a time. */
export function MoreQuestionsCard({ answers, demo, onSave, onEditing }: { answers: Answers; demo: boolean; onSave?: (answers: Answers) => void; onEditing?: (open: boolean) => void }) {
  const [editing, setEditing] = useState<Answers | null>(null);
  const open = (a: Answers | null) => { setEditing(a); onEditing?.(!!a); };
  const have = moreAnswers(answers);
  const done = moreAnsweredCount(have);
  const n = MORE_REQUIRED.length;
  const kpis = MORE_REQUIRED.filter((q) => MORE_KPI[q.id]).length;
  // Required rows always show; optional ones once answered.
  const row = (id: string) => (
    <div key={id} className="contents">
      <dt className="text-muted-foreground">{MORE_QUESTIONS.find((q) => q.id === id)!.prompt}</dt>
      <dd className="font-medium break-words">{answerText(id, have)}</dd>
    </div>
  );
  return (
    <Tile id="me-more" title="More questions: your time and how it feels" label="Estimated" kpis={["EXP-01", "EXP-02", "EXP-03", "EXP-04"]}
      intro={`${kpis} questions, then ${SITUATION.length} about your situation (${SITUATION.filter((q) => q.optional).length} optional), about 2 minutes. Your answers stay in your profile file, and you choose whether to send it to your lead.`}>
      {editing ? (
        <form className="space-y-5" aria-label="More questions" onSubmit={(e) => { e.preventDefault(); onSave?.(moreAnswers(editing)); open(null); }}>
          {MORE_QUESTIONS.filter((q) => shownFor(q, editing)).map((q) => (
            <div key={q.id} className="space-y-5">
              {q.id === SITUATION[0].id && <h3 className="border-t pt-4 text-sm font-semibold">{SITUATION_TITLE}</h3>}
              <div className={q.when ? "ml-4 space-y-2 border-l pl-4" : "space-y-2"}>
                <p id={`q-${q.id}-label`} className="text-sm font-medium">{q.prompt}{q.optional && <span className="font-normal text-muted-foreground"> (optional)</span>}</p>
                <QuestionInput q={q} value={editing[q.id]} onChange={(v) => setEditing((a) => ({ ...a, [q.id]: v }))} />
                {q.kind === "number" && <p id={`q-${q.id}-hint`} className="text-xs text-muted-foreground">{`Between ${q.min} and ${q.max}. Leave it empty if you're not sure; the range then counts 8 to 12 hours.`}</p>}
              </div>
            </div>
          ))}
          <div className="flex flex-wrap gap-3">
            {/* Nothing answered: nothing to save (PR #75 review). */}
            <Button type="submit" disabled={!Object.keys(moreAnswers(editing)).length}>Save my answers</Button>
            <Button type="button" variant="ghost" onClick={() => open(null)}>Cancel</Button>
          </div>
        </form>
      ) : (
        <>
          {done > 0 && (
            <div className="space-y-3">
              <dl className="grid gap-x-4 gap-y-2 text-sm sm:grid-cols-[minmax(0,1fr)_minmax(0,auto)]">{MORE_REQUIRED.filter((q) => MORE_KPI[q.id]).map((q) => row(q.id))}</dl>
              <h3 className="border-t pt-3 text-sm font-semibold">{SITUATION_TITLE}</h3>
              <dl className="grid gap-x-4 gap-y-2 text-sm sm:grid-cols-[minmax(0,1fr)_minmax(0,auto)]">{SITUATION.filter((q) => !q.optional || have[q.id] !== undefined).map((q) => row(q.id))}</dl>
            </div>
          )}
          {demo
            ? <p className="text-xs text-muted-foreground">The demo's invented developer.</p>
            : (
              <div className="flex flex-wrap items-center gap-3">
                <Button variant="outline" onClick={() => open({ ...have })}>{done ? "Change my answers" : `Answer ${MORE_QUESTIONS.filter((q) => !q.when).length} more questions`}</Button>
                {done > 0 && done < n && <span className="text-sm text-muted-foreground">{done} of the {n} questions for everyone answered</span>}
              </div>
            )}
        </>
      )}
    </Tile>
  );
}

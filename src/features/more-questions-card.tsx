// "More questions" on `/me` (B5a, layout A picked by the owner on 11 Dec): the four answers the KPIs need beyond the
// 14 questions, answered in the card itself and kept in the person's own profile file.
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { AGREE, shownFor, type Answers } from "@/data/assessment";
import { MORE_QUESTIONS, MORE_REQUIRED, moreAnswers, moreAnsweredCount } from "@/data/more-questions";
import { Tile } from "@/features/board-tile";
import { QuestionInput } from "@/features/question-input";

/** An answer in words: the option's label, the agree level, or the number of hours. */
function answerText(id: string, answers: Answers): string {
  const q = MORE_QUESTIONS.find((x) => x.id === id)!;
  const v = answers[id];
  if (typeof v !== "string" || v === "") return "Not answered";
  if (q.kind === "scale") return AGREE[Number(v) - 1] ?? v;
  const label = q.options?.find((o) => o.value === v)?.label ?? v;
  const exact = id === "d1" && typeof answers.d1x === "string" && answers.d1x ? ` (about ${answers.d1x} hours)` : "";
  return label + exact;
}

/** `answers`: what the person (or the demo's invented developer) answered before. `onSave` is left out in the demo. */
export function MoreQuestionsCard({ answers, demo, onSave }: { answers: Answers; demo: boolean; onSave?: (answers: Answers) => void }) {
  const [editing, setEditing] = useState<Answers | null>(null);
  const have = moreAnswers(answers);
  const done = moreAnsweredCount(have);
  const n = MORE_REQUIRED.length;
  return (
    <Tile id="me-more" title="More questions: your time and how it feels" label="Estimated" kpis={["EXP-01", "EXP-02", "EXP-03", "EXP-04"]}
      intro={`${n} questions, about a minute. Your answers stay in your profile file. When you share it, your team sees only counts from 5 people, never your own answers.`}>
      {editing ? (
        <form className="space-y-5" aria-label="More questions" onSubmit={(e) => { e.preventDefault(); onSave?.(moreAnswers(editing)); setEditing(null); }}>
          {MORE_QUESTIONS.filter((q) => shownFor(q, editing)).map((q) => (
            <div key={q.id} className={q.when ? "ml-4 space-y-2 border-l pl-4" : "space-y-2"}>
              <p id={`q-${q.id}-label`} className="text-sm font-medium">{q.prompt}{q.optional && <span className="font-normal text-muted-foreground"> (optional)</span>}</p>
              <QuestionInput q={q} value={editing[q.id]} onChange={(v) => setEditing((a) => ({ ...a, [q.id]: v }))} />
              {q.kind === "number" && <p id={`q-${q.id}-hint`} className="text-xs text-muted-foreground">{`Between ${q.min} and ${q.max}. Leave it empty if you're not sure; the range then counts 8 to 12 hours.`}</p>}
            </div>
          ))}
          <div className="flex flex-wrap gap-3">
            <Button type="submit">Save my answers</Button>
            <Button type="button" variant="ghost" onClick={() => setEditing(null)}>Cancel</Button>
          </div>
        </form>
      ) : (
        <>
          {done > 0 && (
            <dl className="grid gap-x-4 gap-y-2 text-sm sm:grid-cols-[minmax(0,1fr)_auto]">
              {MORE_REQUIRED.map((q) => (
                <div key={q.id} className="contents">
                  <dt className="text-muted-foreground">{q.prompt}</dt>
                  <dd className="font-medium">{answerText(q.id, have)}</dd>
                </div>
              ))}
            </dl>
          )}
          {demo
            ? <p className="text-xs text-muted-foreground">The demo's invented developer.</p>
            : (
              <div className="flex flex-wrap items-center gap-3">
                <Button variant="outline" onClick={() => setEditing({ ...have })}>{done ? "Change my answers" : `Answer ${n} more questions`}</Button>
                {done > 0 && done < n && <span className="text-sm text-muted-foreground">{done} of {n} answered</span>}
              </div>
            )}
        </>
      )}
    </Tile>
  );
}

import { FieldError } from "@/components/common/FormFeedback";
import Icon from "@/components/common/Icon";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { CAREER_LIMITS } from "@/constants/career";
import type { InterviewQuestion } from "@/types/path";

interface QuestionErrors {
  question?: { message?: string };
  /** the list's own message, or one per point (e.g. a point that is too long) */
  points?: { message?: string } | ({ message?: string } | undefined)[];
}

/** The list's message, else the first point's. */
const pointsMessage = (e: QuestionErrors["points"]) => (Array.isArray(e) ? e.find((p) => p?.message)?.message : e?.message);

interface InterviewQuestionsFieldProps {
  value: InterviewQuestion[];
  onChange: (v: InterviewQuestion[]) => void;
  errors?: (QuestionErrors | undefined)[] & { message?: string };
}

const newId = () => `q-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;

const iconBtn = "icon-btn h-8.5! w-8.5! text-muted disabled:opacity-40";

/** The roadmap's interview practice questions (F-015): question, key points one per line, reorder and delete. */
const InterviewQuestionsField = ({ value, onChange, errors }: InterviewQuestionsFieldProps) => {
  const edit = (i: number, patch: Partial<InterviewQuestion>) => onChange(value.map((q, j) => (j === i ? { ...q, ...patch } : q)));
  const move = (i: number, by: -1 | 1) => {
    const next = [...value];
    const [q] = next.splice(i, 1);
    if (q) next.splice(i + by, 0, q);
    onChange(next);
  };
  const full = value.length >= CAREER_LIMITS.questions;

  return (
    <div className="flex flex-col gap-3 border-t border-line pt-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="field-label" id="interview-questions">
          Interview questions{" "}
          <span className="font-semibold text-soft">
            ({value.length}/{CAREER_LIMITS.questions})
          </span>
        </span>
        <Button
          variant="outline"
          size="none"
          disabled={full}
          onClick={() => {
            onChange([...value, { id: newId(), question: "", points: [] }]);
            requestAnimationFrame(() => document.getElementById(`interview-q-${value.length}`)?.focus());
          }}
          className="px-3.5 py-2 text-[12.5px] disabled:opacity-45"
        >
          <Icon name="add" size={16} />
          Add question
        </Button>
      </div>
      <FieldError message={errors?.message} />
      {value.length === 0 && (
        <p className="m-0 text-xs font-semibold text-soft">
          No questions yet. Learners see "Interview practice" once there is at least one.
        </p>
      )}
      <ol className="m-0 flex list-none flex-col gap-3 p-0" aria-labelledby="interview-questions">
        {value.map((q, i) => {
          const e = errors?.[i];
          return (
            <li key={q.id} className="flex flex-col gap-3 rounded-2xl border border-line bg-surface2 p-4">
              <div className="flex items-start gap-2">
                <div className="flex min-w-0 flex-1 flex-col gap-1.75">
                  <Label htmlFor={`interview-q-${i}`}>Question {i + 1}</Label>
                  <Input
                    id={`interview-q-${i}`}
                    value={q.question}
                    placeholder="e.g. What is the difference between PUT and PATCH?"
                    aria-invalid={!!e?.question || undefined}
                    onChange={(ev) => edit(i, { question: ev.target.value })}
                  />
                  <FieldError message={e?.question?.message} />
                </div>
                <div className="mt-6.5 flex flex-none gap-1">
                  <button
                    type="button"
                    className={iconBtn}
                    aria-label={`Move question ${i + 1} up`}
                    disabled={i === 0}
                    onClick={() => move(i, -1)}
                  >
                    <Icon name="arrow_upward" size={17} />
                  </button>
                  <button
                    type="button"
                    className={iconBtn}
                    aria-label={`Move question ${i + 1} down`}
                    disabled={i === value.length - 1}
                    onClick={() => move(i, 1)}
                  >
                    <Icon name="arrow_downward" size={17} />
                  </button>
                  <button
                    type="button"
                    className={`${iconBtn} hover:text-danger`}
                    aria-label={`Delete question ${i + 1}`}
                    onClick={() => onChange(value.filter((_, j) => j !== i))}
                  >
                    <Icon name="delete" size={17} />
                  </button>
                </div>
              </div>
              <div className="flex flex-col gap-1.75">
                <Label htmlFor={`interview-p-${i}`}>Key points of a good answer (one per line, up to {CAREER_LIMITS.points})</Label>
                <Textarea
                  id={`interview-p-${i}`}
                  rows={3}
                  value={q.points.join("\n")}
                  aria-invalid={!!e?.points || undefined}
                  onChange={(ev) => edit(i, { points: ev.target.value.split("\n") })}
                />
                <FieldError message={pointsMessage(e?.points)} />
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
};

export default InterviewQuestionsField;

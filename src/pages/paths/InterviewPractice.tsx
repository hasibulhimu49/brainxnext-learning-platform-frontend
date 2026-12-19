import { useEffect, useRef, useState } from "react";
import { Link, Navigate, useParams } from "react-router-dom";
import { API_ERROR_CODES, isApiError } from "@/api/envelope";
import HeroBand from "@/components/common/HeroBand";
import Icon from "@/components/common/Icon";
import { QueryStatus } from "@/components/common/QueryStatus";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import usePageTitle from "@/hooks/usePageTitle";
import { plural } from "@/lib/utils";
import { usePath } from "@/queries/paths";
import type { InterviewQuestion, LearningPath } from "@/types/path";

type Rating = "got" | "practice";

const Question = ({ q, index, total, onRate }: { q: InterviewQuestion; index: number; total: number; onRate: (r: Rating) => void }) => {
  const [revealed, setRevealed] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (index > 0) heading.current?.focus();
  }, [index]);
  return (
    <div className="card flex flex-col gap-5 p-6 sm:p-8">
      <span className="text-[12.5px] font-extrabold text-brand">
        Question {index + 1} of {total}
      </span>
      <h2 ref={heading} tabIndex={-1} className="m-0 font-display text-[clamp(19px,2.4vw,23px)] font-extrabold text-ink outline-none">
        {q.question}
      </h2>
      <div className="flex flex-col gap-1.75">
        <Label htmlFor="practice-answer">Your answer (only for you, not saved)</Label>
        <Textarea id="practice-answer" rows={5} placeholder="Answer as you would out loud, then compare." />
      </div>
      {revealed ? (
        <>
          <div className="flex flex-col gap-2 rounded-2xl bg-surface2 p-4.5" role="region" aria-label="Key points">
            <span className="text-[12px] font-extrabold tracking-[0.06em] text-soft">A GOOD ANSWER COVERS</span>
            <ul className="m-0 flex list-none flex-col gap-1.75 p-0">
              {q.points.map((p) => (
                <li key={p} className="flex items-start gap-2 text-[14px] leading-snug font-semibold text-ink">
                  <Icon name="check_circle" size={17} className="mt-px flex-none text-success" />
                  {p}
                </li>
              ))}
            </ul>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <Button variant="primary" size="none" onClick={() => onRate("got")} className="rounded-xl px-4.5 py-2.75 text-[13.5px]">
              <Icon name="task_alt" size={17} />I covered most of it
            </Button>
            <Button variant="outline" size="none" onClick={() => onRate("practice")} className="rounded-xl px-4.5 py-2.75 text-[13.5px]">
              <Icon name="replay" size={17} />
              Needs more practice
            </Button>
          </div>
        </>
      ) : (
        <Button variant="outline" size="none" onClick={() => setRevealed(true)} className="w-max rounded-xl px-4.5 py-2.75 text-[13.5px]">
          <Icon name="visibility" size={17} />
          Show key points
        </Button>
      )}
    </div>
  );
};

const PracticeView = ({ path }: { path: LearningPath }) => {
  const questions = path.career?.interview ?? [];
  const [ratings, setRatings] = useState<Rating[]>([]);
  const current = questions[ratings.length];
  const toPractise = questions.filter((_, i) => ratings[i] === "practice");

  let body;
  if (!questions.length) {
    body = (
      <div className="card p-6 text-[14.5px] font-semibold text-muted">
        There are no practice questions for this roadmap yet.{" "}
        <Link to={`/paths/${path.id}`} className="font-extrabold">
          Back to the roadmap
        </Link>
      </div>
    );
  } else if (current) {
    body = (
      <Question
        key={current.id}
        q={current}
        index={ratings.length}
        total={questions.length}
        onRate={(r) => setRatings((all) => [...all, r])}
      />
    );
  } else {
    body = (
      <div className="card flex flex-col gap-4 p-6 sm:p-8">
        <h2 className="m-0 font-display text-[22px] font-extrabold text-ink">Practice done</h2>
        <p className="m-0 text-[14.5px] leading-relaxed text-muted">
          You felt good about {questions.length - toPractise.length} of {plural(questions.length, "question")}.
          {toPractise.length > 0 ? " Go over these again, out loud if you can:" : " Nice work. Try again in a few days to keep it fresh."}
        </p>
        {toPractise.length > 0 && (
          <ul className="m-0 flex list-none flex-col gap-1.5 p-0">
            {toPractise.map((q) => (
              <li key={q.id} className="rounded-xl bg-surface2 px-3.5 py-2.5 text-[13.5px] font-bold text-ink">
                {q.question}
              </li>
            ))}
          </ul>
        )}
        <div className="flex flex-wrap gap-2.5">
          <Button variant="primary" size="none" onClick={() => setRatings([])} className="rounded-xl px-4.5 py-2.75 text-[13.5px]">
            <Icon name="replay" size={17} />
            Practise again
          </Button>
          <Link to={`/paths/${path.id}`} className="btn btn-outline rounded-xl px-4.5 py-2.75 text-[13.5px]">
            Back to the roadmap
          </Link>
        </div>
      </div>
    );
  }

  return (
    <>
      <HeroBand>
        <span className="text-[12px] font-extrabold tracking-[0.12em] text-[#8FD8E8]">INTERVIEW PRACTICE</span>
        <h1 className="m-0 font-display text-[clamp(28px,4vw,42px)] font-extrabold tracking-[-0.02em] text-white">{path.title}</h1>
        <p className="m-0 text-[15px] leading-relaxed text-[#C9DAEC]">
          Answer each question in your own words, then compare with the key points. Nothing is graded or saved.
        </p>
      </HeroBand>
      <section className="bg-page px-4.5 py-12 sm:px-6">
        <div className="mx-auto flex max-w-180 flex-col gap-5">
          <Link to={`/paths/${path.id}`} className="inline-flex w-max items-center gap-1 text-[13px] font-bold text-soft hover:text-brand">
            <Icon name="arrow_back" size={16} />
            Back to the roadmap
          </Link>
          {body}
        </div>
      </section>
    </>
  );
};

/** /paths/:pathId/interview — interview practice with the roadmap's questions (F-015). Open to guests. */
const InterviewPractice = () => {
  const { pathId = "" } = useParams();
  const path = usePath(pathId);
  usePageTitle(path.data ? `${path.data.title} · interview practice` : "Interview practice");
  if (isApiError(path.error) && path.error.code === API_ERROR_CODES.notFound) return <Navigate to="/paths" replace />;
  return <QueryStatus query={path}>{(p) => <PracticeView path={p} />}</QueryStatus>;
};

export default InterviewPractice;

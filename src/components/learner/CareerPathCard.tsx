import { Link } from "react-router-dom";
import Icon from "@/components/common/Icon";
import { useCareerPlan } from "@/hooks/useCareerPlan";
import { formatAnswers } from "@/lib/careerMatch";
import { usePath } from "@/queries/paths";
import { useCareerStore } from "@/stores/careerStore";
import type { LearningPath } from "@/types/path";

const shell = "card flex flex-col gap-4 p-6";

/** The goal roadmap: progress and this week's topics. */
const GoalSummary = ({ path }: { path: LearningPath }) => {
  const { roadmap, plan, hours, remaining } = useCareerPlan(path);
  const thisWeek = plan[0]?.items ?? [];
  return (
    <section aria-labelledby="career-goal-heading" className={shell}>
      <div className="flex items-center gap-3.5">
        <span className="flex h-11 w-11 flex-none items-center justify-center rounded-[14px]" style={{ background: path.grad }}>
          <Icon name={path.icon} size={22} className="text-white" />
        </span>
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="text-[11.5px] font-extrabold tracking-[0.08em] text-soft">YOUR CAREER GOAL</span>
          <h2 id="career-goal-heading" className="m-0 font-display text-[17px] font-extrabold text-ink">
            {path.title}
          </h2>
        </span>
        <span className="text-[13px] font-extrabold text-brand">
          {roadmap.done}/{roadmap.total} topics
        </span>
      </div>
      <span className="h-2 overflow-hidden rounded-full bg-chip" aria-hidden="true">
        <span
          className="block h-full rounded-full bg-[linear-gradient(90deg,#1B6FD0,#0E97B0)]"
          style={{ width: `${roadmap.total ? (roadmap.done / roadmap.total) * 100 : 0}%` }}
        />
      </span>

      {remaining.length === 0 ? (
        <p className="m-0 text-[13.5px] font-extrabold text-success">Every topic done. Time for interview practice! 🎉</p>
      ) : !hours ? (
        <p className="m-0 text-[13.5px] font-semibold text-muted">Choose your hours a week to get a weekly plan.</p>
      ) : (
        <div className="flex flex-col gap-2">
          <span className="text-[12px] font-extrabold tracking-[0.06em] text-soft">THIS WEEK · {hours} HOURS</span>
          <ul className="m-0 flex list-none flex-col gap-1.5 p-0">
            {thisWeek.map((item) => (
              <li key={item.node.id}>
                <Link
                  to={`/paths/${path.id}?node=${encodeURIComponent(item.node.id)}`}
                  className="flex items-center justify-between gap-3 rounded-xl bg-surface2 px-3.5 py-2.5 text-[13.5px] font-bold text-ink hover:text-brand"
                >
                  <span className="min-w-0 truncate">{item.node.title}</span>
                  <span className="flex-none text-[12px] font-semibold text-soft">
                    {item.estimated ? "≈" : ""}
                    {item.hours}h
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="flex flex-wrap gap-2.5">
        <Link to={`/paths/${path.id}/plan`} className="btn btn-primary rounded-xl px-4.5 py-2.5 text-[13px]">
          <Icon name="edit_calendar" size={17} />
          Weekly plan
        </Link>
        <Link to={`/paths/${path.id}`} className="btn btn-outline rounded-xl px-4.5 py-2.5 text-[13px]">
          Open roadmap
        </Link>
      </div>
    </section>
  );
};

const FindPath = ({ answers }: { answers: number[] }) => (
  <section aria-labelledby="career-goal-heading" className={shell}>
    <div className="flex items-center gap-3.5">
      <span className="flex h-11 w-11 flex-none items-center justify-center rounded-[14px] bg-chip text-brand">
        <Icon name="explore" size={22} />
      </span>
      <span className="flex min-w-0 flex-col">
        <h2 id="career-goal-heading" className="m-0 font-display text-[17px] font-extrabold text-ink">
          Find your career path
        </h2>
        <span className="text-[13px] font-semibold text-muted">
          {answers.length
            ? "Pick a roadmap from your quiz results and make it your goal."
            : "Not sure what to aim for? Take the 2-minute quiz."}
        </span>
      </span>
    </div>
    <Link
      to={answers.length ? `/paths/find?a=${formatAnswers(answers)}` : "/paths/find"}
      className="btn btn-primary w-max rounded-xl px-4.5 py-2.5 text-[13px]"
    >
      {answers.length ? "See my quiz results" : "Take the quiz"}
      <Icon name="arrow_forward" size={17} />
    </Link>
  </section>
);

/** The goal roadmap, loaded; a goal that is gone (deleted or unpublished) is offered for removal. */
const GoalLoader = ({ pathId }: { pathId: string }) => {
  const path = usePath(pathId);
  const clearGoal = useCareerStore((s) => s.clearGoal);
  if (path.data) return <GoalSummary path={path.data} />;
  if (path.isError) {
    return (
      <section className={shell}>
        <p className="m-0 text-[13.5px] font-semibold text-muted">Your goal roadmap is no longer available.</p>
        <button type="button" onClick={clearGoal} className="btn btn-outline w-max rounded-xl px-4.5 py-2.5 text-[13px]">
          Choose another
        </button>
      </section>
    );
  }
  return <div className={`${shell} h-40 animate-pulse motion-reduce:animate-none`} aria-hidden="true" />;
};

/** Dashboard card (F-015): the career goal and this week's topics, or a way into the career quiz. */
const CareerPathCard = () => {
  const goal = useCareerStore((s) => s.goal);
  const answers = useCareerStore((s) => s.answers);
  return goal ? <GoalLoader pathId={goal.pathId} /> : <FindPath answers={answers} />;
};

export default CareerPathCard;

import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { toast } from "sonner";
import Icon from "@/components/common/Icon";
import { Button } from "@/components/ui/button";
import { useCareerPlan } from "@/hooks/useCareerPlan";
import { plural } from "@/lib/utils";
import { useIsSignedIn } from "@/stores/authStore";
import { useCareerStore, useIsGoal } from "@/stores/careerStore";
import type { LearningPath } from "@/types/path";
import HoursPicker from "./HoursPicker";
import SkillCheckDialog from "./SkillCheckDialog";

/** The skill gap in one line: "5 topics left · ~24 hours · about 3 weeks at 8 hours a week". */
const GapLine = ({ path }: { path: LearningPath }) => {
  const { remaining, totalHours, weeks, hours, estimated } = useCareerPlan(path);
  if (!remaining.length)
    return <p className="m-0 text-[14px] font-extrabold text-success">You&apos;ve done every topic on this roadmap. 🎉</p>;
  return (
    <p className="m-0 text-[14px] leading-relaxed font-bold text-ink">
      {plural(remaining.length, "topic")} left · ~{totalHours} hours
      {weeks !== null && hours ? ` · about ${plural(weeks, "week")} at ${hours} hours a week` : ""}
      {estimated && (
        <span className="block text-[12px] font-semibold text-soft">Topics without a full course are estimated at 1–2 hours each.</span>
      )}
    </p>
  );
};

/** "Make this my goal", pace, skill gap and the links to the plan, the skill check and interview practice (F-015). */
const GoalCard = ({ path }: { path: LearningPath }) => {
  const signedIn = useIsSignedIn();
  const location = useLocation();
  const isGoal = useIsGoal(path.id);
  const hasOtherGoal = useCareerStore((s) => !!s.goal && s.goal.pathId !== path.id);
  const setGoal = useCareerStore((s) => s.setGoal);
  const clearGoal = useCareerStore((s) => s.clearGoal);
  const { roadmap } = useCareerPlan(path);
  const [checking, setChecking] = useState(false);
  const questions = path.career?.interview.length ?? 0;
  const next = encodeURIComponent(`${location.pathname}${location.search}`);

  const interviewLink = questions > 0 && (
    <Link to={`/paths/${path.id}/interview`} className="btn btn-outline rounded-xl px-4 py-2.5 text-[13px]">
      <Icon name="forum" size={17} />
      Interview practice
    </Link>
  );

  return (
    <section aria-labelledby="goal-heading" className="card flex flex-col gap-4 p-6 sm:p-7">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex flex-col gap-1">
          <span className="text-[12px] font-extrabold tracking-[0.08em] text-soft">{isGoal ? "YOUR GOAL" : "YOUR PLAN"}</span>
          <h2 id="goal-heading" className="m-0 font-display text-xl font-extrabold text-ink">
            {isGoal ? `You're working towards ${path.title}` : "Make this your goal"}
          </h2>
          {!isGoal && (
            <p className="m-0 text-[13.5px] leading-relaxed text-muted">
              Get a week-by-week plan at your own pace, and see this week&apos;s topics on your dashboard.
              {hasOtherGoal && " It replaces your current goal."}
            </p>
          )}
        </div>
        {isGoal && (
          <button
            type="button"
            onClick={() => {
              clearGoal();
              toast("Goal removed");
            }}
            className="border-0 bg-transparent p-0 text-[12.5px] font-bold text-soft hover:text-danger"
          >
            Remove goal
          </button>
        )}
      </div>

      {signedIn ? (
        <>
          <HoursPicker />
          <GapLine path={path} />
          <div className="flex flex-wrap items-center gap-2.5">
            {isGoal ? (
              <Link to={`/paths/${path.id}/plan`} className="btn btn-primary rounded-xl px-4.5 py-2.5 text-[13px]">
                <Icon name="edit_calendar" size={17} />
                Weekly plan
              </Link>
            ) : (
              <Button
                variant="primary"
                size="none"
                onClick={() => {
                  setGoal(path.id);
                  toast.success(`${path.title} is now your goal`);
                }}
                className="rounded-xl px-4.5 py-2.5 text-[13px]"
              >
                <Icon name="flag" size={17} />
                Make this my goal
              </Button>
            )}
            <Button variant="outline" size="none" onClick={() => setChecking(true)} className="rounded-xl px-4 py-2.5 text-[13px]">
              <Icon name="task_alt" size={17} />
              Already know some of this?
            </Button>
            {interviewLink}
          </div>
          <SkillCheckDialog path={path} states={roadmap.states} facts={roadmap.facts} open={checking} onOpenChange={setChecking} />
        </>
      ) : (
        <div className="flex flex-wrap items-center gap-2.5">
          <Link to={`/login?next=${next}`} className="btn btn-primary rounded-xl px-4.5 py-2.5 text-[13px]">
            <Icon name="login" size={17} />
            Log in to plan your weeks
          </Link>
          {interviewLink}
        </div>
      )}
    </section>
  );
};

export default GoalCard;

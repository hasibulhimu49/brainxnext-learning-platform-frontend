import { Link, Navigate, useLocation, useParams } from "react-router-dom";
import { toast } from "sonner";
import { API_ERROR_CODES, isApiError } from "@/api/envelope";
import HeroBand from "@/components/common/HeroBand";
import Icon from "@/components/common/Icon";
import { QueryStatus } from "@/components/common/QueryStatus";
import HoursPicker from "@/components/roadmap/HoursPicker";
import { Button } from "@/components/ui/button";
import { useCareerPlan } from "@/hooks/useCareerPlan";
import usePageTitle from "@/hooks/usePageTitle";
import type { PlanWeek } from "@/lib/careerPlan";
import { cn, plural } from "@/lib/utils";
import { usePath } from "@/queries/paths";
import { useIsSignedIn } from "@/stores/authStore";
import { useCareerStore, useIsGoal } from "@/stores/careerStore";
import type { LearningPath } from "@/types/path";

const dayMonth = (iso: string) => new Date(`${iso}T00:00:00`).toLocaleDateString("en-GB", { day: "numeric", month: "short" });

const Week = ({ week, pathId }: { week: PlanWeek; pathId: string }) => {
  const hours = Math.round(week.items.reduce((sum, i) => sum + i.hours, 0) * 10) / 10;
  const current = week.week === 1;
  return (
    <li className={cn("card flex flex-col gap-3 p-5", current && "border-brand! ring-3 ring-brand/15")}>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="m-0 font-display text-[16px] font-extrabold text-ink">
          {current ? "This week" : `Week ${week.week}`}
          <span className="ml-2 text-[12.5px] font-bold text-soft">from {dayMonth(week.starts)}</span>
        </h3>
        <span className="text-[12.5px] font-bold text-muted">~{hours} hours</span>
      </div>
      <ul className="m-0 flex list-none flex-col gap-1.5 p-0">
        {week.items.map((item) => (
          <li key={`${item.node.id}-${item.continued}`}>
            <Link
              to={`/paths/${pathId}?node=${encodeURIComponent(item.node.id)}`}
              className="flex items-center justify-between gap-3 rounded-xl bg-surface2 px-3.5 py-2.5 text-[13.5px] font-bold text-ink hover:text-brand"
            >
              <span className="min-w-0">
                {item.node.title}
                {(item.continued || item.continues) && (
                  <span className="ml-1.5 text-[12px] font-semibold text-soft">
                    {item.continued && item.continues ? "(continued, carries on)" : item.continued ? "(continued)" : "(carries on)"}
                  </span>
                )}
              </span>
              <span className="flex-none text-[12px] font-semibold text-soft">
                {item.estimated ? "≈" : ""}
                {item.hours}h
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </li>
  );
};

const PlanView = ({ path }: { path: LearningPath }) => {
  const location = useLocation();
  const signedIn = useIsSignedIn();
  const isGoal = useIsGoal(path.id);
  const setGoal = useCareerStore((s) => s.setGoal);
  const { plan, remaining, totalHours, hours, estimated } = useCareerPlan(path);

  const body = !signedIn ? (
    <div className="card flex flex-col items-start gap-3 p-6">
      <p className="m-0 text-[14.5px] font-semibold text-muted">Log in to plan your weeks and keep track of what you&apos;ve done.</p>
      <Link to={`/login?next=${encodeURIComponent(location.pathname)}`} className="btn btn-primary rounded-xl px-4.5 py-2.5 text-[13px]">
        <Icon name="login" size={17} />
        Log in
      </Link>
    </div>
  ) : !isGoal ? (
    <div className="card flex flex-col items-start gap-3 p-6">
      <p className="m-0 text-[14.5px] font-semibold text-muted">
        {path.title} isn&apos;t your goal yet. Make it your goal to get a weekly plan.
      </p>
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
    </div>
  ) : (
    <div className="flex flex-col gap-5">
      <div className="card flex flex-col gap-4 p-6">
        <HoursPicker />
        {remaining.length === 0 ? (
          <p className="m-0 text-[14.5px] font-extrabold text-success">Every topic is done. Time to practise interviews and apply! 🎉</p>
        ) : !hours ? (
          <p className="m-0 text-[14px] font-semibold text-muted">
            Choose how many hours a week you can give, and your plan appears below.
          </p>
        ) : (
          <p className="m-0 text-[14px] leading-relaxed font-bold text-ink">
            {plural(remaining.length, "topic")} left · ~{totalHours} hours · {plural(plan.length, "week")} at {hours} hours a week.
            <span className="block text-[12.5px] font-semibold text-soft">
              The plan always starts from today, so falling behind just moves it along. {estimated && "≈ marks an estimate."}
            </span>
          </p>
        )}
      </div>
      {hours && plan.length > 0 && (
        <ol className="m-0 grid list-none grid-cols-1 gap-4 p-0 min-[900px]:grid-cols-2">
          {plan.map((w) => (
            <Week key={w.week} week={w} pathId={path.id} />
          ))}
        </ol>
      )}
    </div>
  );

  return (
    <>
      <HeroBand>
        <span className="text-[12px] font-extrabold tracking-[0.12em] text-[#8FD8E8]">WEEKLY PLAN</span>
        <h1 className="m-0 font-display text-[clamp(28px,4vw,42px)] font-extrabold tracking-[-0.02em] text-white">{path.title}</h1>
        <p className="m-0 text-[15px] leading-relaxed text-[#C9DAEC]">One week at a time. Small steps add up.</p>
      </HeroBand>
      <section className="bg-page px-4.5 py-12 sm:px-6">
        <div className="mx-auto flex max-w-310 flex-col gap-5">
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

/** /paths/:pathId/plan — the goal roadmap's remaining topics, week by week (F-015). */
const PathPlan = () => {
  const { pathId = "" } = useParams();
  const path = usePath(pathId);
  usePageTitle(path.data ? `${path.data.title} · weekly plan` : "Weekly plan");
  if (isApiError(path.error) && path.error.code === API_ERROR_CODES.notFound) return <Navigate to="/paths" replace />;
  return <QueryStatus query={path}>{(p) => <PlanView path={p} />}</QueryStatus>;
};

export default PathPlan;

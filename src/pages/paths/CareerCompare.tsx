import { Link, useSearchParams } from "react-router-dom";
import { selectCls } from "@/components/admin/dialogs/FormDialog";
import HeroBand from "@/components/common/HeroBand";
import Icon from "@/components/common/Icon";
import { QueryStatus } from "@/components/common/QueryStatus";
import CompareTable from "@/components/roadmap/CompareTable";
import { CAREER_LIMITS } from "@/constants/career";
import usePageTitle from "@/hooks/usePageTitle";
import { compareRows, formatCompareIds, parseCompareIds } from "@/lib/careerCompare";
import { useCourses } from "@/queries/courses";
import { usePaths } from "@/queries/paths";
import { useCareerStore } from "@/stores/careerStore";
import type { Course } from "@/types/course";
import type { LearningPath } from "@/types/path";

/** The chosen roadmaps live in `?ids=`; pickers add one, the column's ✕ removes it. */
const CompareView = ({ paths, courses }: { paths: LearningPath[]; courses: Course[] }) => {
  const [params, setParams] = useSearchParams();
  const chosen = parseCompareIds(params.get("ids"), paths);
  const hours = useCareerStore((s) => s.hours);
  const rest = paths.filter((p) => !chosen.includes(p));
  const setIds = (ids: string[]) => setParams(ids.length ? { ids: formatCompareIds(ids) } : {}, { replace: true });
  const ids = chosen.map((p) => p.id);
  const missing = CAREER_LIMITS.compareMin - chosen.length;

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h2 className="m-0 font-display text-[clamp(21px,2.8vw,26px)] font-extrabold text-ink">Side by side</h2>
          <p className="m-0 max-w-160 text-[14px] leading-relaxed text-muted">
            Pick two or three careers. There is no winner here: weigh what matters to you, then open a roadmap to see what you&apos;d learn.
          </p>
        </div>
        {chosen.length < CAREER_LIMITS.compareMax && rest.length > 0 && (
          <label className="flex flex-col gap-1.5 text-[12.5px] font-extrabold text-soft">
            Add a career
            <select
              className={`${selectCls} min-w-56`}
              value=""
              onChange={(e) => {
                if (e.target.value) setIds([...ids, e.target.value]);
              }}
            >
              <option value="">Choose a roadmap…</option>
              {rest.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.title}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>

      {missing > 0 && (
        <p className="m-0 flex items-start gap-2.5 rounded-[18px] border border-line bg-surface2 px-5 py-4 text-[13.5px] leading-relaxed font-semibold text-muted">
          <Icon name="info" size={19} className="mt-px flex-none text-brand" />
          {chosen.length === 0 ? "Choose two careers above to compare them." : "Add one more career to compare it with."}
        </p>
      )}

      {chosen.length > 0 && (
        <CompareTable paths={chosen} rows={compareRows(chosen, courses, hours)} onRemove={(id) => setIds(ids.filter((x) => x !== id))} />
      )}

      <p className="m-0 text-xs font-semibold text-soft">
        Figures are estimates, and every job differs. Use them as a guide, not a promise.
        {!hours && (
          <>
            {" "}
            <Link to="/paths/find" className="font-extrabold">
              Take the career quiz
            </Link>{" "}
            to see how many weeks each would take at your pace.
          </>
        )}
      </p>
    </div>
  );
};

/** /paths/compare — two or three roadmaps side by side (F-016). `?ids=a.b.c` names them. */
const CareerCompare = () => {
  usePageTitle("Compare careers");
  const paths = usePaths();
  const courses = useCourses();
  return (
    <>
      <HeroBand>
        <span className="text-[12px] font-extrabold tracking-[0.12em] text-[#8FD8E8]">CAREER ROADMAPS</span>
        <h1 className="m-0 font-display text-[clamp(30px,4.4vw,46px)] font-extrabold tracking-[-0.02em] text-white">
          Compare <span className="text-grad-hero">careers</span>
        </h1>
        <p className="m-0 text-[15.5px] leading-relaxed text-[#C9DAEC]">
          Stuck between two options? See the work, the demand, the pay and the time each one takes, side by side.
        </p>
      </HeroBand>
      <section className="bg-page px-4.5 py-14 sm:px-6">
        <div className="mx-auto max-w-310">
          <Link to="/paths" className="mb-4 inline-flex w-max items-center gap-1 text-[13px] font-bold text-soft hover:text-brand">
            <Icon name="arrow_back" size={16} />
            All roadmaps
          </Link>
          <QueryStatus query={paths}>
            {(list) => <QueryStatus query={courses}>{(all) => <CompareView paths={list} courses={all} />}</QueryStatus>}
          </QueryStatus>
        </div>
      </section>
    </>
  );
};

export default CareerCompare;

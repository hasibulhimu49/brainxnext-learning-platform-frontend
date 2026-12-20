import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import Icon from "@/components/common/Icon";
import { DEMAND_LABELS, WORK_MODE_LABELS } from "@/constants/career";
import { rangeText, salaryRows } from "@/lib/career";
import { compareLink } from "@/lib/careerCompare";
import { formatTaka } from "@/lib/utils";
import type { CareerProfile } from "@/types/path";

const Fact = ({ icon, label, children }: { icon: string; label: string; children: ReactNode }) => (
  <div className="flex items-start gap-3 rounded-2xl border border-line bg-surface2 px-4 py-3.5">
    <span className="flex h-9 w-9 flex-none items-center justify-center rounded-xl bg-chip text-brand">
      <Icon name={icon} size={19} />
    </span>
    <span className="flex min-w-0 flex-col gap-0.5">
      <span className="text-[11px] font-extrabold tracking-[0.08em] text-soft uppercase">{label}</span>
      <span className="text-[14px] leading-snug font-extrabold text-ink">{children}</span>
    </span>
  </div>
);

/** "About this career" on a roadmap page (F-014). Every row is hidden when it has no value. */
const CareerCard = ({ career, pathId }: { career: CareerProfile; pathId: string }) => {
  const salary = salaryRows(career);
  const months = career.jobReadyMonths;
  return (
    <section aria-labelledby="career-heading" className="card flex flex-col gap-4.5 p-6 sm:p-7">
      <div className="flex flex-col gap-1.5">
        <span className="text-[12px] font-extrabold tracking-[0.08em] text-soft">ABOUT THIS CAREER</span>
        <h2 id="career-heading" className="m-0 font-display text-xl font-extrabold text-ink">
          What the job is like
        </h2>
        {career.dayToDay && <p className="m-0 max-w-200 text-[14.5px] leading-relaxed text-muted">{career.dayToDay}</p>}
      </div>

      {(career.demand || career.workModes.length > 0 || months) && (
        <div className="grid grid-cols-1 gap-3 min-[640px]:grid-cols-3">
          {career.demand && (
            <Fact icon="trending_up" label="Demand">
              {DEMAND_LABELS[career.demand]}
            </Fact>
          )}
          {career.workModes.length > 0 && (
            <Fact icon="business_center" label="Ways of working">
              {career.workModes.map((m) => WORK_MODE_LABELS[m]).join(" · ")}
            </Fact>
          )}
          {months && (
            <Fact icon="schedule" label="Time to job-ready">
              {rangeText(months)} months
            </Fact>
          )}
        </div>
      )}

      {salary.length > 0 && (
        <div className="flex flex-col gap-2.5 border-t border-line pt-4">
          <span className="flex items-center gap-2 text-[13.5px] font-extrabold text-ink">
            <Icon name="payments" size={18} className="text-brand" />
            Typical monthly salary
          </span>
          <dl className="m-0 grid grid-cols-1 gap-2 min-[640px]:grid-cols-3">
            {salary.map(({ label, range }) => (
              <div key={label} className="flex flex-col gap-0.5 rounded-xl bg-surface2 px-4 py-3">
                <dt className="text-[12px] font-bold text-soft">{label}</dt>
                <dd className="m-0 text-[14.5px] font-extrabold text-ink">{rangeText(range, formatTaka)}</dd>
              </div>
            ))}
          </dl>
          <span className="text-xs font-semibold text-soft">Source: {career.salarySource}</span>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="m-0 text-xs font-semibold text-soft">
          Figures are estimates, and every job differs. Use them as a guide, not a promise.
        </p>
        <Link to={compareLink([pathId])} className="inline-flex items-center gap-1.5 text-[13px] font-extrabold">
          <Icon name="compare_arrows" size={17} />
          Compare with another career
        </Link>
      </div>
    </section>
  );
};

export default CareerCard;

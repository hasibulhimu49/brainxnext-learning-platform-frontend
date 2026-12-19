import { SALARY_LEVELS } from "@/constants/career";
import type { CareerProfile, NumberRange } from "@/types/path";

/** Career information helpers (F-014). */

/** "6 – 9", or just "6" when both ends match. */
export const rangeText = (r: NumberRange, format: (n: number) => string = String) =>
  r.min === r.max ? format(r.min) : `${format(r.min)} – ${format(r.max)}`;

/** Salary rows that can be shown: only with a source, and only the levels that have a range. */
export const salaryRows = (career: CareerProfile) =>
  career.salarySource
    ? SALARY_LEVELS.flatMap(([key, label]) => {
        const range = career.salary[key];
        return range ? [{ label, range }] : [];
      })
    : [];

/** Whether a roadmap's career card has anything to show (traits alone are only for the quiz). */
export const hasCareerInfo = (career: CareerProfile | null): career is CareerProfile =>
  !!career &&
  (!!career.dayToDay || !!career.demand || career.workModes.length > 0 || !!career.jobReadyMonths || salaryRows(career).length > 0);

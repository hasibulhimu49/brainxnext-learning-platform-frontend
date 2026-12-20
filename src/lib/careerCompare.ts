import { CAREER_LIMITS, DEMAND_LABELS, SALARY_LEVELS, WORK_MODE_LABELS } from "@/constants/career";
import type { Course } from "@/types/course";
import type { LearningPath } from "@/types/path";
import { rangeText } from "./career";
import { weeksAt } from "./careerMatch";
import { formatTaka, plural } from "./utils";

/*
 * Compare careers (F-016). Pure functions: the roadmaps in the link, and the table's rows.
 * The chosen roadmap ids live in the URL as "?ids=backend-developer.data-analyst".
 */

/** Shown for a value a roadmap doesn't have; never a guess. */
export const NO_VALUE = "—";

/** The roadmaps named in `?ids=`, in that order: known ones only, each once, at most three. */
export const parseCompareIds = (raw: string | null, paths: readonly LearningPath[]): LearningPath[] => {
  const picked: LearningPath[] = [];
  for (const id of (raw ?? "").split(".")) {
    const path = paths.find((p) => p.id === id);
    if (path && !picked.includes(path) && picked.length < CAREER_LIMITS.compareMax) picked.push(path);
  }
  return picked;
};

export const formatCompareIds = (ids: readonly string[]) => ids.join(".");

export const compareLink = (ids: readonly string[]) => (ids.length ? `/paths/compare?ids=${formatCompareIds(ids)}` : "/paths/compare");

const hoursOf = (c: Pick<Course, "hours">) => Number.parseInt(c.hours, 10) || 0;

/** The courses a roadmap links to (each once, topics and sub-topics), from the catalog. */
export const linkedCourses = (path: LearningPath, courses: readonly Course[]): Course[] => {
  const ids = new Set(path.nodes.flatMap((n) => [n.courseId, ...n.subtopics.map((s) => s.courseId)]).filter((id) => id !== null));
  return courses.filter((c) => ids.has(c.id));
};

export interface CompareRow {
  label: string;
  /** one per roadmap, in column order */
  values: string[];
  /** long text: shown in a smaller, lighter style */
  long?: boolean;
}

/**
 * The table's rows for the chosen roadmaps. Salary rows appear only when some roadmap can show a salary
 * (a salary without a source is never shown, as on the career card); the pace row only with `hours`.
 */
export const compareRows = (paths: readonly LearningPath[], courses: readonly Course[], hours: number | null): CompareRow[] => {
  const row = (label: string, value: (p: LearningPath) => string | null | undefined | false, long?: boolean): CompareRow => ({
    label,
    values: paths.map((p) => value(p) || NO_VALUE),
    ...(long ? { long } : {}),
  });
  const linked = new Map(paths.map((p) => [p.id, linkedCourses(p, courses)]));
  const coursesOf = (p: LearningPath) => linked.get(p.id) ?? [];
  const totalHours = (p: LearningPath) => coursesOf(p).reduce((sum, c) => sum + hoursOf(c), 0);
  const salaryShown = (p: LearningPath) => !!p.career?.salarySource;

  const salary = SALARY_LEVELS.map(([key, label]) =>
    row(`${label} salary (a month)`, (p) => {
      const range = salaryShown(p) ? p.career?.salary[key] : null;
      return range && rangeText(range, formatTaka);
    })
  ).filter((r) => r.values.some((v) => v !== NO_VALUE));

  return [
    row("Level", (p) => p.level),
    row("What the job is like", (p) => p.career?.dayToDay, true),
    row("Demand", (p) => p.career?.demand && DEMAND_LABELS[p.career.demand]),
    row("Ways of working", (p) => p.career?.workModes.map((m) => WORK_MODE_LABELS[m]).join(" · ")),
    row("Time to job-ready", (p) => p.career?.jobReadyMonths && `${rangeText(p.career.jobReadyMonths)} months`),
    ...salary,
    ...(salary.length
      ? [
          row(
            "Salary source",
            (p) => salaryShown(p) && salary.some((r) => r.values[paths.indexOf(p)] !== NO_VALUE) && p.career?.salarySource,
            true
          ),
        ]
      : []),
    row("Topics", (p) => String(p.nodes.length)),
    row("Courses", (p) => {
      const list = coursesOf(p);
      return `${list.length} (${list.filter((c) => c.free).length} free)`;
    }),
    row("Course time", (p) => `~${totalHours(p)} hours`),
    ...(hours
      ? [row(`At ${hours} hours a week`, (p) => totalHours(p) > 0 && `About ${plural(weeksAt(totalHours(p), hours), "week")}`)]
      : []),
  ];
};

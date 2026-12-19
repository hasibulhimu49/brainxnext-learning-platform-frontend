import { orderedNodes } from "@/lib/roadmap";
import { useCourses } from "@/queries/courses";
import { useEnrollments } from "@/queries/learning";
import type { Course } from "@/types/course";
import type { LearningPath } from "@/types/path";

export type StepStatus = "completed" | "in_progress" | "owned" | "not_started";

export interface PathStepView {
  course: Course;
  why: string;
  status: StepStatus;
  /** 0–100 when enrolled */
  pct: number;
}

/** "6h" → 6 */
export const hoursOf = (c: Pick<Course, "hours">) => Number.parseInt(c.hours, 10) || 0;

/**
 * The courses a roadmap links to, in learning order, joined with the catalog and (when signed in) the
 * learner's enrolments (F-008; from the graph since F-012). Server data stays in TanStack Query; this only combines it.
 */
export const usePathSteps = (path: LearningPath | undefined) => {
  const courses = useCourses();
  const enrollments = useEnrollments();
  const byId = new Map((courses.data ?? []).map((c) => [c.id, c]));
  const enrolled = new Map((enrollments.data ?? []).map((e) => [e.courseId, e]));

  // each linked course once, at its first appearance in learning order (a whole-course node's text wins over a lesson's)
  const nodes = path ? orderedNodes(path.nodes, path.edges) : [];
  const firstNode = new Map<string, Pick<(typeof nodes)[number], "courseId" | "lessonId" | "summary" | "x" | "y">>();
  // a topic's own course, then its sub-topics' courses, in checklist order
  const linked = nodes.flatMap((n) => [n, ...n.subtopics.map((s) => ({ ...s, x: n.x, y: n.y, subtopics: [] }))]);
  for (const n of linked) {
    if (!n.courseId) continue;
    const seen = firstNode.get(n.courseId);
    if (!seen) firstNode.set(n.courseId, n);
    else if (seen.lessonId && !n.lessonId) firstNode.set(n.courseId, { ...n, x: seen.x, y: seen.y });
  }

  const steps: PathStepView[] = [...firstNode.values()].flatMap((n) => {
    const course = byId.get(n.courseId ?? "");
    if (!course) return [];
    const e = enrolled.get(course.id);
    const status: StepStatus = !e ? "not_started" : e.completedAt ? "completed" : e.pct > 0 ? "in_progress" : "owned";
    return [{ course, why: n.summary, status, pct: e?.pct ?? 0 }];
  });

  const done = steps.filter((s) => s.status === "completed").length;
  const next = steps.find((s) => s.status !== "completed");
  // paid courses the learner doesn't have yet — what "add to cart" would buy
  const toBuy = steps.filter((s) => !s.course.free && s.status === "not_started").map((s) => s.course);

  return {
    courses,
    steps,
    done,
    next,
    toBuy,
    totalHours: steps.reduce((sum, s) => sum + hoursOf(s.course), 0),
    freeCount: steps.filter((s) => s.course.free).length,
  };
};

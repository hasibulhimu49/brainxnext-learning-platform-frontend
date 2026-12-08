import { learnerFacts, lessonCourseIds, NO_FACTS, nodeStates, subtopicProgress } from "@/lib/roadmap";
import { useEnrollments, useLessonProgress } from "@/queries/learning";
import { usePathProgress } from "@/queries/paths";
import { useIsSignedIn } from "@/stores/authStore";
import type { LearningPath } from "@/types/path";

/**
 * Node states of a roadmap for the current visitor (F-012). Guests get states from the structure only.
 * Combines the roadmap with the learner's marks, enrolments and lesson progress; nothing is stored.
 */
export const useRoadmap = (path: LearningPath) => {
  const signedIn = useIsSignedIn();
  const progress = usePathProgress(path.id);
  const enrollments = useEnrollments();
  const lessons = useLessonProgress(lessonCourseIds(path.nodes));

  const facts = signedIn
    ? learnerFacts(
        progress.data?.completed ?? [],
        enrollments.data ?? [],
        lessons.flatMap((q) => (q.data ? [q.data] : []))
      )
    : NO_FACTS;
  const states = nodeStates(path.nodes, path.edges, facts);
  // progress counts topics; a topic with sub-topics completes when its checklist is done
  const done = path.nodes.filter((n) => states.get(n.id) === "completed").length;
  /** topic id → its checklist's done / total, for topics that have sub-topics */
  const checklists = new Map(path.nodes.filter((n) => n.subtopics.length).map((n) => [n.id, subtopicProgress(n, facts)]));

  return { signedIn, facts, states, checklists, done, total: path.nodes.length };
};

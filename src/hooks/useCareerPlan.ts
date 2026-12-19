import { remainingTopics, totalHours, weeklyPlan } from "@/lib/careerPlan";
import { weeksAt } from "@/lib/careerMatch";
import { useCourses } from "@/queries/courses";
import { useCareerStore } from "@/stores/careerStore";
import type { LearningPath } from "@/types/path";
import { hoursOf } from "./usePathSteps";
import { useRoadmap } from "./useRoadmap";

/**
 * Skill gap and weekly plan of a roadmap for the current learner (F-015), at the pace in careerStore.
 * Combines the roadmap's states (useRoadmap) with course lengths; nothing is stored.
 */
export const useCareerPlan = (path: LearningPath) => {
  const roadmap = useRoadmap(path);
  const courses = useCourses();
  const hours = useCareerStore((s) => s.hours);
  const courseHours = new Map((courses.data ?? []).map((c) => [c.id, hoursOf(c)]));
  const remaining = remainingTopics(path, roadmap.states, courseHours, roadmap.facts);
  const total = totalHours(remaining);
  return {
    roadmap,
    hours,
    remaining,
    totalHours: total,
    /** null until a pace is chosen */
    weeks: hours ? (remaining.length ? weeksAt(total, hours) : 0) : null,
    plan: hours ? weeklyPlan(remaining, hours) : [],
    estimated: remaining.some((t) => t.estimated),
  };
};

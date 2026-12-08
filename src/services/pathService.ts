import { api } from "@/api/client";
import type { LearningPath, RoadmapProgress, RoadmapProgressUpdate } from "@/types/path";

/** Learning paths (F-008, provisional endpoints). */
export const pathService = {
  list: () => api.get<LearningPath[]>("/paths"),
  detail: (id: string) => api.get<LearningPath>(`/paths/${encodeURIComponent(id)}`),
  /* F-012: topics the learner marked complete */
  progress: (id: string) => api.get<RoadmapProgress>(`/me/paths/${encodeURIComponent(id)}/progress`),
  setProgress: (id: string, update: RoadmapProgressUpdate) =>
    api.put<RoadmapProgress>(`/me/paths/${encodeURIComponent(id)}/progress`, update),
};

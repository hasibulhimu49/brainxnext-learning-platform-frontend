import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { pathService } from "@/services/pathService";
import { useIsSignedIn } from "@/stores/authStore";
import type { RoadmapProgress, RoadmapProgressUpdate } from "@/types/path";
import { queryKeys } from "./keys";

export const usePaths = () => useQuery({ queryKey: queryKeys.paths.all, queryFn: pathService.list });

export const usePath = (id: string) =>
  useQuery({ queryKey: queryKeys.paths.detail(id), queryFn: () => pathService.detail(id), retry: false });

/** Topics the signed-in learner marked complete on one roadmap (F-012). */
export const usePathProgress = (id: string) =>
  useQuery({ queryKey: queryKeys.me.pathProgress(id), queryFn: () => pathService.progress(id), enabled: useIsSignedIn() && !!id });

/** Mark a topic complete / incomplete. The change shows at once and is rolled back if the save fails. */
export const useSetNodeComplete = (id: string) => {
  const qc = useQueryClient();
  const key = queryKeys.me.pathProgress(id);
  return useMutation({
    mutationFn: (update: RoadmapProgressUpdate) => pathService.setProgress(id, update),
    onMutate: async ({ nodeId, completed }) => {
      await qc.cancelQueries({ queryKey: key });
      const before = qc.getQueryData<RoadmapProgress>(key);
      const marked = new Set(before?.completed ?? []);
      if (completed) marked.add(nodeId);
      else marked.delete(nodeId);
      qc.setQueryData<RoadmapProgress>(key, { pathId: id, completed: [...marked] });
      return { before };
    },
    onError: (_error, _update, context) => {
      if (context?.before) qc.setQueryData(key, context.before);
      else qc.removeQueries({ queryKey: key, exact: true });
    },
    // two quick ticks can overlap; the server's list settles it
    onSettled: () => qc.invalidateQueries({ queryKey: key }),
  });
};

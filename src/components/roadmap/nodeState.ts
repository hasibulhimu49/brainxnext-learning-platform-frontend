import type { NodeState } from "@/lib/roadmap";
import type { RoadmapNode } from "@/types/path";

/** How each roadmap node state looks (F-012). Shared by the canvas, list, legend and drawer. */
export const NODE_STATE: Record<NodeState, { label: string; icon: string; card: string; icon_cls: string; pill: string }> = {
  completed: {
    label: "Completed",
    icon: "check_circle",
    card: "border-success/55 bg-success/10",
    icon_cls: "text-success",
    pill: "bg-success/12 text-success",
  },
  in_progress: {
    label: "In progress",
    icon: "play_circle",
    card: "border-brand/60 bg-brand/8 shadow-[0_0_0_3px_rgba(27,111,208,.14)]",
    icon_cls: "text-brand",
    pill: "bg-chip text-brand",
  },
  available: {
    label: "Available",
    icon: "radio_button_unchecked",
    card: "border-line bg-surface",
    icon_cls: "text-brand",
    pill: "bg-surface2 text-ink",
  },
  locked: {
    label: "Locked",
    icon: "lock",
    card: "border-dashed border-line bg-surface2",
    icon_cls: "text-soft",
    pill: "bg-surface2 text-soft",
  },
};

export const STATE_ORDER: NodeState[] = ["completed", "in_progress", "available", "locked"];

/** "Course", "Lesson" or "Topic". */
export const nodeKind = (n: Pick<RoadmapNode, "courseId" | "lessonId">) => (n.lessonId ? "Lesson" : n.courseId ? "Course" : "Topic");

/** Rendered size of a node on the canvas (the editor and the seed layout use the same grid). */
export const NODE_SIZE = { width: 220, height: 76 } as const;

/** A checklist's done / total. */
export interface ChecklistProgress {
  done: number;
  total: number;
}

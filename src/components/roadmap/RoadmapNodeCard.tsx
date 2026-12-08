import Icon from "@/components/common/Icon";
import type { NodeState } from "@/lib/roadmap";
import { cn } from "@/lib/utils";
import type { RoadmapNode } from "@/types/path";
import { NODE_SIZE, NODE_STATE, nodeKind, type ChecklistProgress } from "./nodeState";

/** "2/5" pill with a mini bar: how much of a topic's sub-topic checklist is done. In the editor (no learner) only the count. */
export const ChecklistBadge = ({ progress, className }: { progress: ChecklistProgress | number; className?: string }) => {
  if (typeof progress === "number")
    return (
      <span
        className={cn("inline-flex items-center gap-1 rounded-full bg-chip px-2 py-0.5 text-[10.5px] font-extrabold text-brand", className)}
      >
        <Icon name="checklist" size={13} />
        {progress === 1 ? "1 sub-topic" : `${progress} sub-topics`}
      </span>
    );
  const { done, total } = progress;
  return (
    <span
      className={cn("inline-flex items-center gap-1.5 rounded-full bg-chip px-2 py-0.5 text-[10.5px] font-extrabold text-brand", className)}
      aria-label={`${done} of ${total} sub-topics done`}
      title={`${done} of ${total} sub-topics done`}
    >
      <Icon name="checklist" size={13} />
      {done}/{total}
      <span className="h-1 w-8 overflow-hidden rounded-full bg-surface2" aria-hidden="true">
        <span
          className="block h-full rounded-full bg-[linear-gradient(90deg,#1B6FD0,#0E97B0)]"
          style={{ width: `${total ? (done / total) * 100 : 0}%` }}
        />
      </span>
    </span>
  );
};

/** The look of one roadmap node: kind, title, state and its sub-topic badge. Used inside the canvas (learner and editor). */
const RoadmapNodeCard = ({
  node,
  state,
  checklist,
  selected,
  invalid,
  className,
}: {
  node: Pick<RoadmapNode, "title" | "courseId" | "lessonId">;
  /** null in the editor, where there is no learner */
  state: NodeState | null;
  /** learner: done / total sub-topics; editor: how many there are; nothing when the topic has none */
  checklist?: ChecklistProgress | number;
  selected?: boolean;
  /** editor: the node has an error */
  invalid?: boolean;
  className?: string;
}) => {
  const meta = state ? NODE_STATE[state] : null;
  return (
    <span
      className={cn(
        "flex items-center gap-2.5 rounded-2xl border-[1.5px] px-3.5 py-2.5 text-left shadow-card transition-colors",
        meta?.card ?? "border-line bg-surface",
        selected && "border-brand! ring-3 ring-brand/25",
        invalid && "border-danger!",
        className
      )}
      style={{ width: NODE_SIZE.width, minHeight: NODE_SIZE.height }}
    >
      <Icon
        name={meta?.icon ?? (node.lessonId ? "smart_display" : node.courseId ? "school" : "topic")}
        size={22}
        className={cn("flex-none", meta?.icon_cls ?? "text-brand")}
      />
      <span className="flex min-w-0 flex-col gap-0.5">
        <span className="text-[10px] leading-none font-extrabold tracking-[0.12em] text-soft uppercase">
          {nodeKind(node)}
          {meta ? ` · ${meta.label}` : ""}
        </span>
        <span className={cn("line-clamp-2 text-[13.5px] leading-tight font-extrabold", state === "locked" ? "text-muted" : "text-ink")}>
          {node.title || "Untitled topic"}
        </span>
        {checklist !== undefined && (typeof checklist === "number" ? checklist > 0 : checklist.total > 0) && (
          <ChecklistBadge progress={checklist} className="mt-0.5 self-start" />
        )}
      </span>
    </span>
  );
};

export default RoadmapNodeCard;

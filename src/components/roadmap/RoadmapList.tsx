import Icon from "@/components/common/Icon";
import { stagesOf, type NodeState } from "@/lib/roadmap";
import { cn } from "@/lib/utils";
import type { LearningPath } from "@/types/path";
import { NODE_STATE, nodeKind, type ChecklistProgress } from "./nodeState";
import { ChecklistBadge } from "./RoadmapNodeCard";

/** The roadmap as a list grouped by stage (F-012): the default on phones and the fully accessible view. */
const RoadmapList = ({
  path,
  states,
  checklists,
  onOpen,
}: {
  path: LearningPath;
  states: ReadonlyMap<string, NodeState>;
  /** topic id → done / total sub-topics, for topics that have them */
  checklists: ReadonlyMap<string, ChecklistProgress>;
  onOpen: (id: string) => void;
}) => {
  const parents = new Map<string, string[]>();
  for (const e of path.edges) parents.set(e.to, [...(parents.get(e.to) ?? []), e.from]);
  const titleOf = new Map(path.nodes.map((n) => [n.id, n.title]));
  return (
    <ol className="m-0 flex list-none flex-col gap-6 p-0">
      {stagesOf(path.nodes, path.edges).map((stage, i) => (
        <li key={stage[0]?.id ?? i} className="flex flex-col gap-2.5">
          <h3 className="m-0 text-[12px] font-extrabold tracking-[0.12em] text-soft">STAGE {i + 1}</h3>
          <ul className="m-0 flex list-none flex-col gap-2.5 p-0">
            {stage.map((n) => {
              const state = states.get(n.id) ?? "available";
              const meta = NODE_STATE[state];
              const needs = (parents.get(n.id) ?? []).map((p) => titleOf.get(p)).filter(Boolean);
              const checklist = checklists.get(n.id);
              return (
                <li key={n.id}>
                  <button
                    type="button"
                    onClick={() => onOpen(n.id)}
                    className={cn(
                      "flex w-full items-center gap-3.5 rounded-2xl border-[1.5px] px-4 py-3.5 text-left transition-colors hover:border-brand",
                      meta.card
                    )}
                  >
                    <Icon name={meta.icon} size={22} className={cn("flex-none", meta.icon_cls)} />
                    <span className="flex min-w-0 flex-1 flex-col gap-1">
                      <span className="text-[14px] leading-snug font-extrabold text-ink">{n.title}</span>
                      <span className="text-[12px] font-semibold text-soft">
                        {nodeKind(n)}
                        {needs.length ? ` · after ${needs.join(", ")}` : ""}
                      </span>
                      {checklist && <ChecklistBadge progress={checklist} className="self-start" />}
                    </span>
                    <span className={`pill flex-none ${meta.pill}`}>{meta.label}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </li>
      ))}
    </ol>
  );
};

export default RoadmapList;

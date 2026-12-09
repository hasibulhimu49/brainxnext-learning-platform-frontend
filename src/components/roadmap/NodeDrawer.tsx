import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { errorMessage } from "@/api/envelope";
import { Alert } from "@/components/common/FormFeedback";
import Icon from "@/components/common/Icon";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { flattenLessons } from "@/lib/lessons";
import {
  childrenOf,
  isNodeDone,
  isSubtopicDone,
  missingPrerequisites,
  parentsOf,
  subtopicProgress,
  type LearnerFacts,
  type NodeState,
} from "@/lib/roadmap";
import { videoEmbedUrl } from "@/lib/video";
import { cn, courseCover, formatTaka } from "@/lib/utils";
import { useCourse, useCourses } from "@/queries/courses";
import { useEnrollments } from "@/queries/learning";
import { useSetNodeComplete } from "@/queries/paths";
import type { LearningPath, RoadmapNode, RoadmapSubtopic } from "@/types/path";
import { NODE_STATE, nodeKind } from "./nodeState";
import { ChecklistBadge } from "./RoadmapNodeCard";

interface DrawerProps {
  path: LearningPath;
  /** the open node; null closes the drawer */
  node: RoadmapNode | null;
  states: ReadonlyMap<string, NodeState>;
  facts: LearnerFacts;
  signedIn: boolean;
  onOpen: (id: string) => void;
  onClose: () => void;
}

/** A small clickable list of related nodes (prerequisites / unlocks). */
const Related = ({
  title,
  ids,
  path,
  states,
  onOpen,
}: { title: string; ids: string[] } & Pick<DrawerProps, "path" | "states" | "onOpen">) => {
  const nodes = ids.flatMap((id) => path.nodes.filter((n) => n.id === id));
  if (!nodes.length) return null;
  return (
    <section className="flex flex-col gap-2">
      <h3 className="m-0 text-[11.5px] font-extrabold tracking-[0.12em] text-soft uppercase">{title}</h3>
      <ul className="m-0 flex list-none flex-col gap-1.5 p-0">
        {nodes.map((n) => {
          const meta = NODE_STATE[states.get(n.id) ?? "available"];
          return (
            <li key={n.id}>
              <button
                type="button"
                onClick={() => onOpen(n.id)}
                className="flex w-full items-center gap-2.5 rounded-xl border border-line bg-surface2 px-3 py-2.5 text-left text-[13px] font-bold text-ink hover:border-brand"
              >
                <Icon name={meta.icon} size={18} className={meta.icon_cls} />
                <span className="min-w-0 flex-1">{n.title}</span>
                <span className="text-[11.5px] font-extrabold text-soft">{meta.label}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
};

/** The course (or lesson) a topic or sub-topic links to, with the right next action. */
const LinkedCourse = ({ node, compact = false }: { node: Pick<RoadmapNode, "courseId" | "lessonId">; compact?: boolean }) => {
  const courseId = node.courseId ?? "";
  const course = useCourses().data?.find((c) => c.id === courseId);
  const detail = useCourse(courseId);
  const enrollment = useEnrollments().data?.find((e) => e.courseId === courseId);
  if (!course) return null;
  const lesson = node.lessonId && detail.data ? flattenLessons(detail.data.curriculum).find((l) => l.id === node.lessonId) : undefined;

  const [label, to] = node.lessonId
    ? ["Open lesson", `/learn/${course.id}/${node.lessonId}`]
    : enrollment
      ? [enrollment.completedAt ? "Review course" : "Continue course", `/learn/${course.id}`]
      : course.free
        ? ["Start free", `/learn/${course.id}`]
        : ["View course", `/courses/${course.id}`];

  return (
    <section className="flex flex-col gap-2">
      {!compact && (
        <h3 className="m-0 text-[11.5px] font-extrabold tracking-[0.12em] text-soft uppercase">
          {node.lessonId ? "Linked lesson" : "Linked course"}
        </h3>
      )}
      <div className="flex flex-col gap-3 rounded-2xl border border-line bg-surface p-3.5">
        <div className="flex items-center gap-3">
          <span
            className="flex h-14 w-24 flex-none items-center justify-center overflow-hidden rounded-xl"
            style={{ background: courseCover(course) }}
            aria-hidden="true"
          >
            {!course.img && <Icon name={course.icon} size={22} className="text-white/90" />}
          </span>
          <span className="flex min-w-0 flex-col gap-0.5">
            {lesson && <span className="text-[13.5px] leading-snug font-extrabold text-ink">{lesson.lesson.title}</span>}
            <span className={cn("leading-snug font-bold", lesson ? "text-[12px] text-soft" : "text-[13.5px] text-ink")}>
              {course.title}
            </span>
            <span className="text-[12px] font-bold text-soft">
              {course.free ? "Free" : formatTaka(course.price)} · {course.hours}
              {enrollment && !node.lessonId ? ` · ${enrollment.pct}% done` : ""}
            </span>
          </span>
        </div>
        <Link to={to} className="btn btn-outline w-full rounded-[13px] px-4 py-2.75 text-[13.5px]">
          <Icon name={node.lessonId ? "smart_display" : "school"} size={18} />
          {label}
        </Link>
      </div>
    </section>
  );
};

/** A sub-topic's video, played in the drawer (YouTube / Vimeo), or a plain link for anything else. */
const SubtopicVideo = ({ sub }: { sub: RoadmapSubtopic }) => {
  if (!sub.videoUrl) return null;
  const embed = videoEmbedUrl(sub.videoUrl);
  if (!embed)
    return (
      <a href={sub.videoUrl} target="_blank" rel="noreferrer" className="btn btn-outline w-full rounded-[13px] px-4 py-2.75 text-[13.5px]">
        <Icon name="smart_display" size={18} />
        Watch the video
      </a>
    );
  return (
    <iframe
      src={embed}
      title={`${sub.title} — video`}
      loading="lazy"
      allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
      allowFullScreen
      className="aspect-video w-full rounded-xl border-0 bg-black"
    />
  );
};

/**
 * A topic's sub-topics as a checklist: tick one to mark it complete, open its title to read it,
 * watch its video and follow its course link. Ticks need a session and the topic's prerequisites.
 */
const SubtopicChecklist = ({
  path,
  node,
  states,
  facts,
  signedIn,
}: Pick<DrawerProps, "path" | "states" | "facts" | "signedIn"> & { node: RoadmapNode }) => {
  const [open, setOpen] = useState<string | null>(null);
  const save = useSetNodeComplete(path.id);
  const missing = missingPrerequisites(node.id, path.nodes, path.edges, facts);
  const progress = subtopicProgress(node, facts);

  return (
    <section className="flex flex-col gap-2">
      <span className="flex items-center justify-between gap-3">
        <h3 className="m-0 text-[11.5px] font-extrabold tracking-[0.12em] text-soft uppercase">Sub-topics</h3>
        {signedIn && <ChecklistBadge progress={progress} />}
      </span>
      {save.isError && <Alert>{errorMessage(save.error)}</Alert>}
      <ul className="m-0 flex list-none flex-col gap-1.5 p-0">
        {node.subtopics.map((sub) => {
          const meta = NODE_STATE[states.get(sub.id) ?? "available"];
          const marked = facts.marked.has(sub.id);
          const learned = !marked && isSubtopicDone(sub, facts);
          const done = marked || learned;
          const blocked = !done && missing.length > 0;
          const expanded = open === sub.id;
          const detailsId = `sub-${sub.id}`;
          return (
            <li key={sub.id} className={cn("rounded-xl border bg-surface2", expanded ? "border-brand/50" : "border-line")}>
              <div className="flex items-center gap-2 px-2 py-1.5">
                {signedIn ? (
                  <button
                    type="button"
                    role="checkbox"
                    aria-checked={done}
                    aria-label={`${sub.title} complete`}
                    title={
                      learned
                        ? "Done through the linked lesson or course"
                        : blocked
                          ? `Finish ${missing.map((m) => m.title).join(", ")} first`
                          : undefined
                    }
                    disabled={learned || blocked || save.isPending}
                    onClick={() => save.mutate({ nodeId: sub.id, completed: !marked })}
                    className={cn(
                      "flex size-7 flex-none items-center justify-center rounded-lg border-[1.5px] transition-colors disabled:cursor-not-allowed",
                      done ? "border-success bg-success text-white" : "border-line bg-surface text-transparent hover:border-brand",
                      blocked && "opacity-50"
                    )}
                  >
                    <Icon name="check" size={17} />
                  </button>
                ) : (
                  <Icon name={meta.icon} size={20} className={cn("mx-1 flex-none", meta.icon_cls)} />
                )}
                <button
                  type="button"
                  aria-expanded={expanded}
                  aria-controls={detailsId}
                  onClick={() => setOpen(expanded ? null : sub.id)}
                  className="flex min-w-0 flex-1 items-center gap-2 rounded-lg border-0 bg-transparent px-1.5 py-1.5 text-left"
                >
                  <span className={cn("min-w-0 flex-1 text-[13.5px] font-bold", done ? "text-soft line-through" : "text-ink")}>
                    {sub.title}
                  </span>
                  {sub.videoUrl && <Icon name="smart_display" size={17} className="flex-none text-soft" />}
                  {sub.courseId && !sub.videoUrl && (
                    <Icon name={sub.lessonId ? "smart_display" : "school"} size={17} className="flex-none text-soft" />
                  )}
                  <Icon name={expanded ? "expand_less" : "expand_more"} size={19} className="flex-none text-soft" />
                </button>
              </div>
              {expanded && (
                <div id={detailsId} className="flex flex-col gap-3 border-t border-line px-3.5 py-3.5">
                  <p className="m-0 text-[13px] leading-relaxed text-muted">{sub.summary || "No description yet."}</p>
                  <SubtopicVideo sub={sub} />
                  {sub.courseId && <LinkedCourse node={sub} compact />}
                  {blocked && signedIn && (
                    <p className="m-0 text-[12.5px] font-semibold text-soft">Finish {missing.map((m) => m.title).join(", ")} first.</p>
                  )}
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
};

/** The "Mark complete" area: depends on sign-in, state and prerequisites. */
const CompleteAction = ({ path, node, facts, signedIn }: Pick<DrawerProps, "path" | "facts" | "signedIn"> & { node: RoadmapNode }) => {
  const location = useLocation();
  const save = useSetNodeComplete(path.id);
  if (!signedIn) {
    const next = encodeURIComponent(`${location.pathname}${location.search}`);
    return (
      <Link to={`/login?next=${next}`} className="btn btn-primary w-full rounded-[13px] px-5 py-3.25 text-[14px]">
        <Icon name="login" size={18} />
        Log in to track your progress
      </Link>
    );
  }
  const marked = facts.marked.has(node.id);
  // a topic with a checklist completes through it
  if (node.subtopics.length && !marked) {
    const { done, total } = subtopicProgress(node, facts);
    return isNodeDone(node, facts) ? (
      <p role="status" className="m-0 rounded-xl bg-success/10 px-4 py-3 text-center text-[13.5px] font-extrabold text-success">
        Done: {done === total ? `all ${total} sub-topics finished.` : `you finished the linked ${node.lessonId ? "lesson" : "course"}.`}
      </p>
    ) : (
      <p role="status" className="m-0 rounded-xl bg-surface2 px-4 py-3 text-center text-[13px] font-bold text-muted">
        Completes when all {total} sub-topics are done ({total - done} to go).
      </p>
    );
  }
  if (!marked && isNodeDone(node, facts)) {
    return (
      <p role="status" className="m-0 rounded-xl bg-success/10 px-4 py-3 text-center text-[13.5px] font-extrabold text-success">
        Done: you finished the linked {node.lessonId ? "lesson" : "course"}.
      </p>
    );
  }
  const missing = missingPrerequisites(node.id, path.nodes, path.edges, facts);
  const blocked = !marked && missing.length > 0;
  return (
    <div className="flex flex-col gap-2.5">
      {save.isError && <Alert>{errorMessage(save.error)}</Alert>}
      <Button
        variant={marked ? "outline" : "primary"}
        size="none"
        shape="rounded"
        disabled={blocked || save.isPending}
        onClick={() => save.mutate({ nodeId: node.id, completed: !marked })}
        className="w-full px-5 py-3.25 text-[14px]"
      >
        <Icon name={marked ? "undo" : "check_circle"} size={18} />
        {marked ? "Mark incomplete" : "Mark complete"}
      </Button>
      {blocked && (
        <p className="m-0 text-center text-[12.5px] font-semibold text-soft">Finish {missing.map((m) => m.title).join(", ")} first.</p>
      )}
    </div>
  );
};

/** Side drawer (bottom sheet on phones) with one roadmap topic (F-012). */
const NodeDrawer = ({ path, node, states, facts, signedIn, onOpen, onClose }: DrawerProps) => {
  const state = node ? (states.get(node.id) ?? "available") : "available";
  const meta = NODE_STATE[state];
  return (
    <Dialog open={!!node} onOpenChange={(open) => !open && onClose()}>
      <DialogContent
        className={cn(
          "drawer-in top-0 right-0 left-auto h-dvh max-h-dvh w-full max-w-110 translate-x-0 translate-y-0 gap-5.5 overflow-y-auto rounded-none rounded-l-[26px] px-6 py-7",
          "max-sm:top-auto max-sm:bottom-0 max-sm:left-0 max-sm:h-auto max-sm:max-h-[88dvh] max-sm:max-w-none max-sm:rounded-none max-sm:rounded-t-[26px]"
        )}
      >
        {node && (
          <>
            <div className="flex flex-col gap-2.5 pr-8">
              <span className="flex flex-wrap items-center gap-2">
                <span className={`pill ${meta.pill}`}>
                  <Icon name={meta.icon} size={14} className="mr-1 align-[-2px]" />
                  {meta.label}
                </span>
                <span className="text-[11.5px] font-extrabold tracking-[0.12em] text-soft uppercase">{nodeKind(node)}</span>
              </span>
              <DialogTitle className="text-[22px] leading-tight">{node.title}</DialogTitle>
              <DialogDescription>{node.summary || "No description yet."}</DialogDescription>
            </div>
            {node.courseId && <LinkedCourse node={node} />}
            <Related title="Prerequisites" ids={parentsOf(path.edges)(node.id)} path={path} states={states} onOpen={onOpen} />
            {node.subtopics.length > 0 && (
              <SubtopicChecklist key={node.id} path={path} node={node} states={states} facts={facts} signedIn={signedIn} />
            )}
            <Related title="Unlocks" ids={childrenOf(path.edges)(node.id)} path={path} states={states} onOpen={onOpen} />
            <div className="mt-auto border-t border-line pt-5">
              <CompleteAction path={path} node={node} facts={facts} signedIn={signedIn} />
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
};

export default NodeDrawer;

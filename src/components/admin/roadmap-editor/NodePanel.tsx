import { selectCls } from "@/components/admin/dialogs/FormDialog";
import { FieldError } from "@/components/common/FormFeedback";
import Icon from "@/components/common/Icon";
import { nodeKind } from "@/components/roadmap/nodeState";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useState } from "react";
import { toast } from "sonner";
import { SortableList, SortableRow } from "@/components/admin/course-editor/Sortable";
import VideoUpload from "@/components/admin/VideoUpload";
import { ROADMAP_LIMITS } from "@/constants/roadmap";
import { flattenLessons } from "@/lib/lessons";
import { wouldCreateCycle } from "@/lib/roadmap";
import { useCourse, useCourses } from "@/queries/courses";
import type { RoadmapNode, RoadmapSubtopic } from "@/types/path";
import type { RoadmapGraphApi } from "./useRoadmapGraph";

/** Field errors of one sub-topic, by field name. */
export type SubtopicErrors = Partial<Record<"title" | "summary" | "courseId" | "lessonId" | "videoUrl", string>>;

/** Field errors of one topic, by field name; `subs` holds its sub-topics' errors by sub-topic id. */
export type TopicErrors = Partial<Record<"title" | "summary" | "courseId" | "lessonId" | "subtopics", string>> & {
  subs?: Record<string, SubtopicErrors>;
};

interface NodePanelProps {
  api: RoadmapGraphApi;
  node: RoadmapNode;
  errors?: TopicErrors;
  onEdited: (id: string) => void;
}

interface LinkFieldsProps {
  /** prefix of the fields' ids */
  idBase: string;
  item: Pick<RoadmapNode, "courseId" | "lessonId">;
  errors: { courseId?: string; lessonId?: string };
  onChange: (patch: Pick<RoadmapNode, "courseId" | "lessonId">) => void;
}

/** Lessons of the chosen course ("Class 12 — The PECS rule"). */
const LessonSelect = ({ idBase, item, onChange, error }: Omit<LinkFieldsProps, "errors"> & { error?: string }) => {
  const course = useCourse(item.courseId ?? "");
  const lessons = course.data ? flattenLessons(course.data.curriculum) : [];
  return (
    <div className="flex flex-col gap-1.75">
      <Label htmlFor={`${idBase}-lesson`}>Lesson</Label>
      <select
        id={`${idBase}-lesson`}
        className={selectCls}
        value={item.lessonId ?? ""}
        disabled={!course.data}
        aria-invalid={!!error || undefined}
        onChange={(e) => onChange({ courseId: item.courseId, lessonId: e.target.value || null })}
      >
        <option value="">Whole course</option>
        {lessons.map((l) => (
          <option key={l.id} value={l.id}>
            Class {l.number} — {l.lesson.title}
          </option>
        ))}
      </select>
      <FieldError message={error} />
    </div>
  );
};

/** Linked course, then (once one is picked) a lesson of it. */
const LinkFields = ({ idBase, item, errors, onChange }: LinkFieldsProps) => {
  const courses = useCourses().data ?? [];
  return (
    <>
      <div className="flex flex-col gap-1.75">
        <Label htmlFor={`${idBase}-course`}>Linked course</Label>
        <select
          id={`${idBase}-course`}
          className={selectCls}
          value={item.courseId ?? ""}
          aria-invalid={!!errors.courseId || undefined}
          onChange={(e) => onChange({ courseId: e.target.value || null, lessonId: null })}
        >
          <option value="">No course</option>
          {courses.map((c) => (
            <option key={c.id} value={c.id}>
              {c.title}
            </option>
          ))}
        </select>
        <FieldError message={errors.courseId} />
      </div>
      {item.courseId && <LessonSelect idBase={idBase} item={item} error={errors.lessonId} onChange={onChange} />}
    </>
  );
};

interface SubtopicItemProps {
  sub: RoadmapSubtopic;
  index: number;
  open: boolean;
  errors: SubtopicErrors;
  onToggle: () => void;
  onChange: (patch: Partial<Omit<RoadmapSubtopic, "id">>, record?: boolean) => void;
  onRemove: () => void;
}

/** One sub-topic of the checklist: a row to drag or open, and its fields when open. */
const SubtopicItem = ({ sub, index, open, errors, onToggle, onChange, onRemove }: SubtopicItemProps) => {
  const base = `sub-${sub.id}`;
  const name = sub.title || "Untitled sub-topic";
  const invalid = Object.values(errors).some(Boolean);
  return (
    <SortableRow
      id={sub.id}
      handleLabel={`Move ${name}`}
      className={`rounded-[13px] border bg-surface ${invalid ? "border-danger" : "border-line"}`}
    >
      {(handle) => (
        <>
          <div className="flex items-center gap-1.5 py-1.5 pr-1.5 pl-2.5">
            {handle}
            <button
              type="button"
              aria-expanded={open}
              aria-controls={`${base}-fields`}
              onClick={onToggle}
              className="flex min-w-0 flex-1 cursor-pointer items-center gap-2 border-0 bg-transparent py-1 text-left text-[13px] font-bold text-ink"
            >
              <span className="text-[11px] font-extrabold text-soft">{index + 1}.</span>
              <span className={`min-w-0 flex-1 truncate ${sub.title ? "" : "text-soft"}`}>{name}</span>
              <Icon name={open ? "expand_less" : "expand_more"} size={18} className="text-soft" />
            </button>
            <Button
              variant="ghost"
              size="none"
              onClick={onRemove}
              aria-label={`Delete ${name}`}
              title="Delete sub-topic"
              className="size-7.5 text-soft hover:text-danger"
            >
              <Icon name="delete" size={17} />
            </Button>
          </div>
          {/* hidden, not removed, when collapsed: a video upload in it keeps going */}
          <div id={`${base}-fields`} hidden={!open} className="flex flex-col gap-3.5 border-t border-line px-3 pt-3 pb-3.5">
            <div className="flex flex-col gap-1.75">
              <Label htmlFor={`${base}-title`}>Sub-topic title</Label>
              <Input
                id={`${base}-title`}
                placeholder="e.g. HTTP status codes"
                value={sub.title}
                aria-invalid={!!errors.title || undefined}
                onChange={(e) => onChange({ title: e.target.value })}
              />
              <FieldError message={errors.title} />
            </div>
            <div className="flex flex-col gap-1.75">
              <Label htmlFor={`${base}-summary`}>Description</Label>
              <Textarea
                id={`${base}-summary`}
                rows={2}
                placeholder="What this step covers"
                value={sub.summary}
                aria-invalid={!!errors.summary || undefined}
                onChange={(e) => onChange({ summary: e.target.value })}
              />
              <FieldError message={errors.summary} />
            </div>
            <LinkFields idBase={base} item={sub} errors={errors} onChange={(patch) => onChange(patch, true)} />
            <div className="flex flex-col gap-1.75">
              <Label htmlFor={`${base}-video`}>Video URL</Label>
              <VideoUpload label={name} onUploaded={(url) => onChange({ videoUrl: url }, true)}>
                {(uploadButton) => (
                  <div className="flex items-center gap-2">
                    <Input
                      id={`${base}-video`}
                      type="url"
                      inputMode="url"
                      placeholder="https://youtu.be/…"
                      value={sub.videoUrl ?? ""}
                      aria-invalid={!!errors.videoUrl || undefined}
                      aria-describedby={`${base}-video-hint`}
                      onChange={(e) => onChange({ videoUrl: e.target.value || null })}
                      className="min-w-0 flex-1"
                    />
                    {uploadButton}
                  </div>
                )}
              </VideoUpload>
              <span id={`${base}-video-hint`} className="text-xs font-semibold text-soft">
                A YouTube or Vimeo link, or upload a video. Learners watch it in the topic drawer.
              </span>
              <FieldError message={errors.videoUrl} />
            </div>
          </div>
        </>
      )}
    </SortableRow>
  );
};

/** The topic's ordered checklist: add, open to edit, drag (or arrow keys) to reorder, delete. */
const SubtopicsEditor = ({
  api,
  node,
  errors,
  onEdited,
}: {
  api: RoadmapGraphApi;
  node: RoadmapNode;
  errors: TopicErrors;
  onEdited: () => void;
}) => {
  // open rows; one stays open while it is edited, even after its error clears
  const [openIds, setOpenIds] = useState<ReadonlySet<string>>(new Set());
  const keepOpen = (id: string) => setOpenIds((ids) => (ids.has(id) ? ids : new Set(ids).add(id)));
  const toggle = (id: string) =>
    setOpenIds((ids) => {
      const next = new Set(ids);
      if (!next.delete(id)) next.add(id);
      return next;
    });
  const subs = node.subtopics;
  const full = subs.length >= ROADMAP_LIMITS.subtopics;

  const add = () => {
    const id = api.addSubtopic(node.id);
    keepOpen(id);
    onEdited();
    requestAnimationFrame(() => document.getElementById(`sub-${id}-title`)?.focus());
  };

  return (
    <section className="flex flex-col gap-2" aria-labelledby="topic-subtopics">
      <div className="flex items-baseline justify-between gap-3">
        <h3 id="topic-subtopics" className="field-label m-0">
          Sub-topics
        </h3>
        <span className="text-xs font-semibold text-soft">
          {subs.length}/{ROADMAP_LIMITS.subtopics}
        </span>
      </div>
      {subs.length === 0 ? (
        <p className="m-0 text-xs font-semibold text-soft">
          Optional. Break this topic into steps; learners tick them off and the topic completes when all are done.
        </p>
      ) : (
        <SortableList
          ids={subs.map((s) => s.id)}
          itemName="Sub-topic"
          onMove={(from, to) => {
            api.moveSubtopic(node.id, from, to);
            onEdited();
          }}
        >
          <div className="flex flex-col gap-1.5">
            {subs.map((sub, i) => {
              const subErrors = errors.subs?.[sub.id] ?? {};
              return (
                <SubtopicItem
                  key={sub.id}
                  sub={sub}
                  index={i}
                  open={openIds.has(sub.id) || Object.values(subErrors).some(Boolean)}
                  errors={subErrors}
                  onToggle={() => toggle(sub.id)}
                  onChange={(patch, record) => {
                    keepOpen(sub.id);
                    api.updateSubtopic(node.id, sub.id, patch, { record });
                    onEdited();
                  }}
                  onRemove={() => {
                    api.removeSubtopic(node.id, sub.id);
                    onEdited();
                    toast.success("Sub-topic deleted (Undo brings it back)");
                  }}
                />
              );
            })}
          </div>
        </SortableList>
      )}
      <FieldError message={errors.subtopics} />
      <Button variant="outline" size="none" onClick={add} disabled={full} className="self-start px-4 py-2.25 text-[12.5px]">
        <Icon name="add" size={16} />
        Add sub-topic
      </Button>
    </section>
  );
};

/** Edit the selected topic. Also the keyboard way to link topics (Prerequisites) and to delete one. */
const NodePanel = ({ api, node, errors = {}, onEdited }: NodePanelProps) => {
  const others = api.graph.nodes.filter((n) => n.id !== node.id);
  const isPrereq = (id: string) => api.graph.edges.some((e) => e.from === id && e.to === node.id);
  const unlocks = api.graph.edges.filter((e) => e.from === node.id).length;

  const edit = (patch: Partial<RoadmapNode>, record = false) => {
    api.updateNode(node.id, patch, { record });
    onEdited(node.id);
  };

  const remove = () => {
    api.removeNode(node.id);
    toast.success(node.subtopics.length ? "Topic and its sub-topics deleted (Undo brings them back)" : "Topic deleted");
  };

  return (
    <div className="flex flex-col gap-4" aria-label="Topic">
      <div className="flex items-center justify-between gap-3">
        <span className="text-[10.5px] font-extrabold tracking-[0.12em] text-soft uppercase">{nodeKind(node)}</span>
        <Button variant="ghost" size="none" onClick={() => api.select(null)} className="px-2.5 py-1.5 text-xs text-muted">
          Done
        </Button>
      </div>

      <div className="flex flex-col gap-1.75">
        <Label htmlFor="topic-title">Topic title</Label>
        <Input
          id="topic-title"
          placeholder="e.g. REST APIs"
          value={node.title}
          aria-invalid={!!errors.title || undefined}
          onChange={(e) => edit({ title: e.target.value })}
        />
        <FieldError message={errors.title} />
      </div>

      <div className="flex flex-col gap-1.75">
        <Label htmlFor="topic-summary">Summary</Label>
        <Textarea
          id="topic-summary"
          rows={3}
          placeholder="What learners get from this topic"
          value={node.summary}
          aria-invalid={!!errors.summary || undefined}
          onChange={(e) => edit({ summary: e.target.value })}
        />
        <FieldError message={errors.summary} />
      </div>

      <LinkFields idBase="topic" item={node} errors={errors} onChange={(patch) => edit(patch, true)} />

      <SubtopicsEditor api={api} node={node} errors={errors} onEdited={() => onEdited(node.id)} />

      <fieldset className="m-0 flex flex-col gap-2 border-0 p-0">
        <legend className="field-label mb-1.75">Prerequisites</legend>
        {others.length === 0 ? (
          <p className="m-0 text-xs font-semibold text-soft">Add another topic to link it here.</p>
        ) : (
          <ul className="m-0 flex max-h-56 list-none flex-col gap-1 overflow-y-auto p-0">
            {others.map((o) => {
              const checked = isPrereq(o.id);
              const loop = !checked && wouldCreateCycle(api.graph.edges, o.id, node.id);
              return (
                <li key={o.id}>
                  <label
                    className={`flex items-center gap-2.5 rounded-[11px] px-2.5 py-2 text-[13px] font-semibold ${
                      loop ? "cursor-not-allowed text-soft" : "cursor-pointer text-ink hover:bg-surface2"
                    }`}
                  >
                    <input
                      type="checkbox"
                      className="size-4 accent-(--brand-text)"
                      checked={checked}
                      disabled={loop}
                      onChange={() => (checked ? api.disconnect(o.id, node.id) : api.connect(o.id, node.id))}
                    />
                    <span className="min-w-0 flex-1 truncate">{o.title || "Untitled topic"}</span>
                    {loop && <span className="text-[11px] font-bold text-soft">would loop</span>}
                  </label>
                </li>
              );
            })}
          </ul>
        )}
        <span className="text-xs font-semibold text-soft">
          Learners finish the ticked topics first. This topic unlocks {unlocks === 1 ? "1 topic" : `${unlocks} topics`}.
        </span>
      </fieldset>
      <Button variant="outline" size="none" onClick={remove} className="self-start px-4 py-2.25 text-[12.5px] text-danger">
        <Icon name="delete" size={16} />
        Delete topic
      </Button>
    </div>
  );
};

export default NodePanel;

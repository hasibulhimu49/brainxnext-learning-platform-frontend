import { zodResolver } from "@hookform/resolvers/zod";
import { ReactFlowProvider, useReactFlow } from "@xyflow/react";
import { useEffect, useRef, useState } from "react";
import { useForm, type FieldPath } from "react-hook-form";
import { Link, useNavigate, useParams } from "react-router-dom";
import { toast } from "sonner";
import { ApiError, errorMessage } from "@/api/envelope";
import EditorCard from "@/components/admin/course-editor/EditorCard";
import CareerDetailsCard from "@/components/admin/roadmap-editor/CareerDetailsCard";
import EditorCanvas from "@/components/admin/roadmap-editor/EditorCanvas";
import NodePanel, { type SubtopicErrors, type TopicErrors } from "@/components/admin/roadmap-editor/NodePanel";
import RoadmapDetailsCard from "@/components/admin/roadmap-editor/RoadmapDetailsCard";
import { InvalidTopics, useRoadmapGraph, type Graph } from "@/components/admin/roadmap-editor/useRoadmapGraph";
import ConfirmDialog from "@/components/common/ConfirmDialog";
import { Alert } from "@/components/common/FormFeedback";
import Icon from "@/components/common/Icon";
import LogoMark from "@/components/common/LogoMark";
import { QueryStatus } from "@/components/common/QueryStatus";
import ThemeToggle from "@/components/common/ThemeToggle";
import { NODE_SIZE } from "@/components/roadmap/nodeState";
import { Button } from "@/components/ui/button";
import usePageTitle from "@/hooks/usePageTitle";
import { plural } from "@/lib/utils";
import { useAdminPath, useCreatePath, useUpdatePath } from "@/queries/admin";
import {
  defaultRoadmapDetails,
  emptyCareer,
  roadmapDetailsSchema,
  roadmapDraftSchema,
  roadmapPublishSchema,
  type RoadmapDetailsValues,
  type RoadmapDraftValues,
} from "@/schemas/roadmap";
import type { AdminPathDetail } from "@/types/admin";
import type { RoadmapStatus } from "@/types/path";

/*
 * Admin roadmap editor (F-012): /admin/roadmaps/new and /admin/roadmaps/:pathId/edit.
 * Details are a React Hook Form; the skill tree lives in React Flow state (useRoadmapGraph).
 */

const DETAIL_FIELDS = new Set<string>(["title", "tagline", "description", "icon", "grad", "level", "outcomes"]);
const TOPIC_FIELDS = new Set<string>(["title", "summary", "courseId", "lessonId", "subtopics"]);
const SUBTOPIC_FIELDS = new Set<string>(["title", "summary", "courseId", "lessonId", "videoUrl"]);

/** Just the ids the issue paths point at. */
type IssueTarget = readonly { id: string; subtopics: readonly { id: string }[] }[];

interface Issue {
  path: PropertyKey[];
  message: string;
}

const isIssueList = (v: unknown): v is Issue[] =>
  Array.isArray(v) && v.every((i: unknown) => typeof i === "object" && i !== null && "path" in i && "message" in i);

const detailsOf = (d: RoadmapDraftValues): RoadmapDetailsValues => ({
  title: d.title,
  tagline: d.tagline,
  description: d.description,
  icon: d.icon,
  grad: d.grad,
  level: d.level,
  outcomes: d.outcomes,
  career: d.career ?? emptyCareer(),
});

const EMPTY_GRAPH: Graph = { nodes: [], edges: [] };

const RoadmapEditor = ({ initial }: { initial?: AdminPathDetail }) => {
  const editing = !!initial;
  usePageTitle(initial ? `Edit · ${initial.title}` : "New roadmap");
  const navigate = useNavigate();
  const flow = useReactFlow();
  const create = useCreatePath();
  const update = useUpdatePath();
  const save = editing ? update : create;
  const api = useRoadmapGraph(initial ? { nodes: initial.draft.nodes, edges: initial.draft.edges } : EMPTY_GRAPH);
  const [baseline, setBaseline] = useState(() => JSON.stringify(api.graph));
  const [status, setStatus] = useState<RoadmapStatus>(initial?.status ?? "draft");
  const [topicErrors, setTopicErrors] = useState<Record<string, TopicErrors>>({});
  const [graphError, setGraphError] = useState<string | null>(null);
  const [confirmLeave, setConfirmLeave] = useState(false);
  const [confirmUnpublish, setConfirmUnpublish] = useState(false);
  const canvasBox = useRef<HTMLDivElement>(null);
  const backTo = "/admin/roadmaps";
  const {
    control,
    register,
    getValues,
    setError,
    clearErrors,
    reset,
    formState: { errors, isDirty },
  } = useForm<RoadmapDetailsValues>({
    resolver: zodResolver(roadmapDetailsSchema),
    defaultValues: initial ? detailsOf(initial.draft) : defaultRoadmapDetails(),
  });
  const unsaved = isDirty || JSON.stringify(api.graph) !== baseline;
  const { undo } = api;

  // unsaved-changes guard for reloads / closing the tab (the back link asks with a dialog)
  useEffect(() => {
    if (!unsaved) return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [unsaved]);

  // Ctrl / Cmd + Z undoes the last change to the tree (not while typing in a field)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!(e.metaKey || e.ctrlKey) || e.shiftKey || e.key.toLowerCase() !== "z") return;
      if (e.target instanceof HTMLElement && e.target.closest("input, textarea, select, [contenteditable]")) return;
      e.preventDefault();
      undo();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [undo]);

  /** Put schema / API issues on the fields, the topics and the tree. */
  const showIssues = (issues: Issue[], nodes: IssueTarget) => {
    const topics: Record<string, TopicErrors> = {};
    let tree: string | null = null;
    for (const { path, message } of issues) {
      const [head, index, field, subIndex, subField] = path;
      if (head === "nodes" && typeof index === "number") {
        const node = nodes[index];
        if (!node) continue;
        const errors = (topics[node.id] ??= {});
        const sub = field === "subtopics" && typeof subIndex === "number" ? node.subtopics[subIndex] : undefined;
        if (sub) {
          // a sub-topic's field: shown in its row of the topic panel, and the topic is marked invalid
          const key = typeof subField === "string" && SUBTOPIC_FIELDS.has(subField) ? (subField as keyof SubtopicErrors) : "title";
          const subs = (errors.subs ??= {});
          subs[sub.id] = { [key]: message, ...subs[sub.id] };
        } else {
          const key = typeof field === "string" && TOPIC_FIELDS.has(field) ? (field as Exclude<keyof TopicErrors, "subs">) : "title";
          errors[key] ??= message;
        }
      } else if (head === "nodes" || head === "edges") {
        tree ??= message;
      } else if (head === "career") {
        // nested, e.g. career.salary.fresher or career.salarySource
        setError(path.join(".") as FieldPath<RoadmapDetailsValues>, { message });
      } else if (typeof head === "string" && DETAIL_FIELDS.has(head)) {
        setError(head as FieldPath<RoadmapDetailsValues>, { message });
      }
    }
    setTopicErrors(topics);
    setGraphError(tree);
    const first = Object.keys(topics)[0];
    if (first) api.select(first);
  };

  const validated = (as: RoadmapStatus) => {
    clearErrors();
    setTopicErrors({});
    setGraphError(null);
    const details = getValues();
    // blank lines in the multi-line fields are dropped
    const career = details.career && {
      ...details.career,
      interview: details.career.interview.map((q) => ({ ...q, points: q.points.map((p) => p.trim()).filter(Boolean) })),
      projects: details.career.projects.map((x) => ({ ...x, skills: x.skills.map((s) => s.trim()).filter(Boolean) })),
    };
    const values = { ...details, career, outcomes: details.outcomes.map((o) => o.trim()).filter(Boolean), ...api.graph };
    const result = (as === "published" ? roadmapPublishSchema : roadmapDraftSchema).safeParse(values);
    if (result.success) return result.data;
    showIssues(result.error.issues, values.nodes);
    return null;
  };

  const onSaveError = (error: Error, nodes: IssueTarget) => {
    if (error instanceof ApiError && isIssueList(error.details)) showIssues(error.details, nodes);
  };

  const saveAs = (as: RoadmapStatus) => {
    const data = validated(as);
    if (!data) return;
    const snapshot = JSON.stringify(api.graph);
    const savedDetails = getValues();
    const done =
      as === "published"
        ? status === "published"
          ? "Changes saved"
          : "Roadmap published"
        : status === "published"
          ? "Roadmap unpublished"
          : "Draft saved";
    if (!initial) {
      create.mutate(
        { path: data, status: as },
        {
          onSuccess: ({ id }) => {
            setBaseline(snapshot);
            reset(savedDetails);
            toast.success(done);
            void navigate(`/admin/roadmaps/${id}/edit`, { replace: true });
          },
          onError: (e) => onSaveError(e, data.nodes),
        }
      );
      return;
    }
    update.mutate(
      { id: initial.id, patch: { path: data, status: as } },
      {
        onSuccess: (detail) => {
          setStatus(detail.status);
          setBaseline(snapshot);
          reset(savedDetails);
          setConfirmUnpublish(false);
          toast.success(done);
        },
        onError: (e) => onSaveError(e, data.nodes),
      }
    );
  };

  /** A new topic in the middle of the visible canvas, nudged so it never lands on another one. */
  const addTopic = () => {
    const box = canvasBox.current?.getBoundingClientRect();
    const centre = box
      ? flow.screenToFlowPosition({ x: box.left + box.width / 2, y: box.top + box.height / 2 })
      : { x: NODE_SIZE.width / 2, y: NODE_SIZE.height / 2 };
    let x = Math.round((centre.x - NODE_SIZE.width / 2) / 10) * 10;
    let y = Math.round((centre.y - NODE_SIZE.height / 2) / 10) * 10;
    while (api.graph.nodes.some((n) => Math.abs(n.x - x) < 30 && Math.abs(n.y - y) < 30)) {
      x += 30;
      y += 30;
    }
    api.addNode({ x, y });
    // the panel's title field is the next thing to fill in
    requestAnimationFrame(() => document.getElementById("topic-title")?.focus());
  };

  const clearTopicError = (id: string) =>
    setTopicErrors((all) => {
      if (!all[id]) return all;
      const { [id]: _cleared, ...rest } = all;
      return rest;
    });

  const invalidTopics = new Set(Object.keys(topicErrors));
  const problemCount = invalidTopics.size;
  const { nodes, edges } = api.graph;
  const published = status === "published";

  return (
    <div className="min-h-screen bg-page text-ink">
      {/* standalone page (no layout), so it renders its own skip link */}
      <a href="#main" className="skip-link">
        Skip to content
      </a>
      <nav className="sticky top-0 z-60 border-b border-line bg-surface">
        <div className="mx-auto flex max-w-360 items-center gap-2 px-3.5 py-3 sm:gap-3.5 sm:px-6">
          <Link
            to={backTo}
            title="Back to roadmaps"
            aria-label="Back to roadmaps"
            className="icon-btn h-9.5! w-9.5! text-muted"
            onClick={(e) => {
              if (!unsaved) return;
              e.preventDefault();
              setConfirmLeave(true);
            }}
          >
            <Icon name="arrow_back" size={19} />
          </Link>
          <div className="flex items-center gap-2.5 max-[379px]:sr-only">
            <LogoMark size={36} className="hidden sm:block" />
            <div className="flex flex-col leading-tight">
              <h1 className="m-0 font-display text-[15.5px] font-extrabold whitespace-nowrap text-ink">
                {editing ? "Edit roadmap" : "New roadmap"}
              </h1>
              <span className="text-[10.5px] font-extrabold tracking-[0.12em] whitespace-nowrap text-soft max-[420px]:hidden">
                ADMIN · {published ? "PUBLISHED" : "DRAFT"}
                {unsaved ? " · UNSAVED" : ""}
              </span>
            </div>
          </div>
          <div className="ml-auto flex items-center gap-1.5 sm:gap-2.25">
            <ThemeToggle className="h-9.5! w-9.5! max-sm:hidden" />
            {initial && published && (
              <a
                href={`/paths/${initial.id}`}
                target="_blank"
                rel="noreferrer"
                title="View live roadmap"
                aria-label="View live roadmap (opens in a new tab)"
                className="icon-btn h-9.5! w-9.5! text-muted max-sm:hidden"
              >
                <Icon name="open_in_new" size={18} />
              </a>
            )}
            {published ? (
              <>
                <Button
                  variant="outline"
                  size="md"
                  onClick={() => setConfirmUnpublish(true)}
                  disabled={save.isPending}
                  className="px-3.5 whitespace-nowrap sm:px-5"
                >
                  Unpublish
                </Button>
                <Button
                  variant="primary"
                  size="none"
                  onClick={() => saveAs("published")}
                  disabled={save.isPending}
                  className="px-4 py-3 text-[13px] whitespace-nowrap sm:px-5.5"
                >
                  <Icon name="save" size={17} className="max-[420px]:hidden" />
                  Save changes
                </Button>
              </>
            ) : (
              <>
                <Button
                  variant="outline"
                  size="md"
                  onClick={() => saveAs("draft")}
                  disabled={save.isPending}
                  className="px-3.5 whitespace-nowrap sm:px-5"
                >
                  Save draft
                </Button>
                <Button
                  variant="primary"
                  size="none"
                  onClick={() => saveAs("published")}
                  disabled={save.isPending}
                  className="px-4 py-3 text-[13px] whitespace-nowrap sm:px-5.5"
                >
                  <Icon name="rocket_launch" size={17} className="max-[420px]:hidden" />
                  Publish
                </Button>
              </>
            )}
          </div>
        </div>
      </nav>

      <main id="main" className="mx-auto flex max-w-360 flex-col gap-5 px-3.5 pt-7 pb-22 sm:px-6">
        {save.isError && <Alert>{errorMessage(save.error)}</Alert>}
        {(graphError || problemCount > 0) && (
          <Alert>{graphError ?? `${plural(problemCount, "topic")} need${problemCount === 1 ? "s" : ""} attention (red border).`}</Alert>
        )}

        <RoadmapDetailsCard control={control} register={register} errors={errors} />

        <EditorCard
          title="Skill tree"
          className="gap-3.5!"
          action={
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="none"
                onClick={api.undo}
                disabled={!api.canUndo}
                title="Undo (Ctrl+Z)"
                className="px-3.5 py-2.25 text-[12.5px] disabled:opacity-45"
              >
                <Icon name="undo" size={16} />
                Undo
              </Button>
              <Button variant="primary" size="none" onClick={addTopic} className="px-4 py-2.25 text-[12.5px]">
                <Icon name="add" size={16} />
                Add topic
              </Button>
            </div>
          }
        >
          <div className="grid grid-cols-1 gap-4 min-[1081px]:grid-cols-[minmax(0,1fr)_340px]">
            <div ref={canvasBox} className="h-[620px] overflow-hidden rounded-[18px] border border-line bg-surface2 max-sm:h-[440px]">
              <InvalidTopics.Provider value={invalidTopics}>
                <EditorCanvas api={api} label="Roadmap editor canvas" />
              </InvalidTopics.Provider>
            </div>
            <aside aria-label="Topic details" className="rounded-[18px] border border-line bg-surface p-4.5 sm:p-5">
              {api.selected ? (
                <NodePanel api={api} node={api.selected} errors={topicErrors[api.selected.id]} onEdited={clearTopicError} />
              ) : (
                <div className="flex flex-col gap-3.5 text-[13px] leading-relaxed font-semibold text-muted">
                  <span className="text-[10.5px] font-extrabold tracking-[0.12em] text-soft uppercase">
                    {plural(nodes.length, "topic")} · {plural(edges.length, "link")}
                  </span>
                  {nodes.length === 0 ? (
                    <p className="m-0">No topics yet. Add the first one, then link the topics that build on it.</p>
                  ) : (
                    <p className="m-0">Select a topic to edit it, link its prerequisites, add its sub-topics or delete it.</p>
                  )}
                  <ul className="m-0 flex list-disc flex-col gap-1.5 pl-4.5 text-xs">
                    <li>Drag a topic to move it.</li>
                    <li>Drag from a topic's bottom dot to another topic: the second one then needs the first.</li>
                    <li>Select a link or topic and press Delete to remove it.</li>
                    <li>Links can't form a loop.</li>
                  </ul>
                </div>
              )}
            </aside>
          </div>
        </EditorCard>

        <CareerDetailsCard control={control} register={register} errors={errors} />

        <div className="flex items-start gap-2.5 rounded-[18px] border border-line bg-surface2 px-4.5 py-4">
          <Icon name="checklist" size={17} className="mt-px text-brand" />
          <span className="text-xs leading-relaxed font-semibold text-muted">
            To publish: a title, a tagline and at least one topic, every topic titled, and a source for any salary figures. Drafts save
            anytime and stay hidden from learners.
          </span>
        </div>
      </main>

      <ConfirmDialog
        open={confirmLeave}
        onOpenChange={setConfirmLeave}
        title="Discard unsaved changes?"
        description="You have changes that haven't been saved. Leave this page and lose them?"
        confirmLabel="Discard changes"
        danger
        onConfirm={() => {
          setConfirmLeave(false);
          void navigate(backTo);
        }}
      />
      <ConfirmDialog
        open={confirmUnpublish}
        onOpenChange={setConfirmUnpublish}
        title="Unpublish this roadmap?"
        description="It disappears from /paths and becomes a draft (your edits are saved too). Learners keep their progress."
        confirmLabel="Unpublish"
        danger
        pending={update.isPending}
        onConfirm={() => saveAs("draft")}
      />
    </div>
  );
};

/** /admin/roadmaps/new, or /admin/roadmaps/:pathId/edit (loads the roadmap first). */
const AdminRoadmapEditor = () => {
  const { pathId } = useParams();
  const path = useAdminPath(pathId ?? "");
  return (
    <ReactFlowProvider>
      {pathId ? (
        <QueryStatus query={path} className="min-h-screen bg-page">
          {(data) => <RoadmapEditor key={data.id} initial={data} />}
        </QueryStatus>
      ) : (
        <RoadmapEditor key="new" />
      )}
    </ReactFlowProvider>
  );
};

export default AdminRoadmapEditor;

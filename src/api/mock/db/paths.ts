import { lessonIdsOf } from "./curricula";
import { createCollection } from "./store";
import type { RoadmapDraftValues } from "@/schemas/roadmap";
import type { AdminPathDetail, AdminPathRow } from "@/types/admin";
import type { LearningPath, RoadmapEdge, RoadmapNode, RoadmapStatus, RoadmapSubtopic } from "@/types/path";

const g = (a: string, b: string) => `linear-gradient(135deg,${a},${b})`;

/** Canvas grid for the seeded roadmaps: columns 260px apart, rows 150px apart. */
const at = (col: number, row: number) => ({ x: col * 260, y: row * 150 });

type Seed = [
  key: string,
  title: string,
  summary: string,
  courseId: string | null,
  lessonId: string | null,
  col: number,
  row: number,
  after: string[],
];

type SubSeed = [
  key: string,
  title: string,
  summary: string,
  parent: string,
  courseId: string | null,
  lessonId: string | null,
  videoUrl: string | null,
];

/** Build a roadmap graph from compact rows; ids are "<path>.<key>". `subs` are the topics' checklists, in order (F-012). */
const graph = (pathId: string, rows: Seed[], subs: SubSeed[] = []): { nodes: RoadmapNode[]; edges: RoadmapEdge[] } => ({
  nodes: rows.map(([key, title, summary, courseId, lessonId, col, row]): RoadmapNode => ({
    id: `${pathId}.${key}`,
    title,
    summary,
    courseId,
    lessonId,
    subtopics: subs
      .filter((sub) => sub[3] === key)
      .map(([subKey, subTitle, subSummary, , subCourse, subLesson, videoUrl]) => ({
        id: `${pathId}.${subKey}`,
        title: subTitle,
        summary: subSummary,
        courseId: subCourse,
        lessonId: subLesson,
        videoUrl,
      })),
    ...at(col, row),
  })),
  edges: rows.flatMap(([key, , , , , , , after]) =>
    after.map((p) => ({ id: `${pathId}.${p}>${key}`, from: `${pathId}.${p}`, to: `${pathId}.${key}` }))
  ),
});

const SEEDED_AT = "2026-11-26T09:00:00.000Z";

/** Career roadmaps (F-008), as prerequisite graphs since F-012. All seeded roadmaps are published. */
export const SEED_PATHS = (): LearningPath[] => [
  {
    id: "backend-developer",
    title: "Backend Developer",
    tagline: "From Java fundamentals to databases and clean, reviewable code.",
    description:
      "Learn to write type-safe Java, keep a codebase clean, model and query data with SQL, and collaborate with Git like a professional team. Ends with projects you can show in an interview.",
    icon: "dns",
    grad: g("#1B6FD0", "#0E97B0"),
    level: "Beginner",
    outcomes: [
      "Write type-safe, reusable Java",
      "Spot and refactor code smells",
      "Design schemas and write real SQL",
      "Work in a team with Git and pull requests",
    ],
    status: "published",
    updatedAt: SEEDED_AT,
    ...graph(
      "backend-developer",
      [
        [
          "fund",
          "Programming fundamentals",
          "Variables, control flow, functions and how a program runs. Everything else on this roadmap builds on it.",
          null,
          null,
          1,
          0,
          [],
        ],
        ["java", "Type-safe Java", "Type-safe Java is the base every backend service is built on.", "java-generics", null, 0, 1, ["fund"]],
        [
          "sql",
          "Data modelling and SQL",
          "Every backend stores data — model it and query it well.",
          "sql-query-to-model",
          null,
          2,
          1,
          ["fund"],
        ],
        [
          "pecs",
          "Wildcards and the PECS rule",
          "The one rule that makes generic APIs flexible: producer extends, consumer super.",
          "java-generics",
          "3-4",
          0,
          2,
          ["java"],
        ],
        ["smells", "Clean, readable code", "Learn to keep that code readable before it grows.", "code-smells", null, 1, 2, ["java"]],
        [
          "git",
          "Git and code review",
          "Ship like a team: branches, reviews and clean history.",
          "git-collaboration",
          null,
          0,
          3,
          ["smells"],
        ],
        [
          "rest",
          "Designing REST APIs",
          "Resources, status codes and versioning: how your service talks to the outside world.",
          null,
          null,
          2,
          3,
          ["smells", "sql"],
        ],
        [
          "js",
          "The frontend that calls you",
          "Understand the JavaScript that calls your APIs.",
          "modern-javascript",
          null,
          1,
          4,
          ["git", "rest"],
        ],
      ],
      [
        [
          "fund-types",
          "Variables and types",
          "Values, types and how a program keeps track of them.",
          "fund",
          null,
          null,
          "https://youtu.be/ircakgWb5qY",
        ],
        ["fund-flow", "Control flow", "if, loops and early returns: deciding what runs next.", "fund", null, null, null],
        ["java-classes", "Generic classes", "Write one class that works for many types.", "java", "java-generics", "1-2", null],
        // the demo student has done class 2 and is on class 11, so Type-safe Java shows 1/2
        ["java-super", "Consumers with ? super", "Accept any supertype where your code only writes.", "java", "java-generics", "3-3", null],
        ["rest-status", "HTTP status codes", "200, 201, 400, 404, 500: say what happened in one number.", "rest", null, null, null],
        ["rest-version", "API versioning", "Change an API without breaking the apps that already call it.", "rest", null, null, null],
      ]
    ),
  },
  {
    id: "data-analyst",
    title: "Data Analyst",
    tagline: "Clean data, query it, chart it and turn it into decisions.",
    description:
      "Go from spreadsheets to a real analyst toolkit: Python and pandas for cleaning, SQL for querying, charts that tell a story, and product and marketing analytics to answer business questions.",
    icon: "insights",
    grad: g("#3FA457", "#0E97B0"),
    level: "Beginner",
    outcomes: [
      "Clean and analyse data with pandas",
      "Answer questions with SQL",
      "Build clear, honest charts",
      "Measure products and campaigns",
    ],
    status: "published",
    updatedAt: SEEDED_AT,
    ...graph("data-analyst", [
      [
        "basics",
        "Spreadsheets and data basics",
        "Rows, columns, types and tidy data: the habits that make every later step easier.",
        null,
        null,
        1,
        0,
        [],
      ],
      ["python", "Python and pandas", "Python and pandas are the analyst's daily tools.", "python-data-analysis", null, 0, 1, ["basics"]],
      [
        "sql",
        "Querying with SQL",
        "Most company data lives in a database — query it yourself.",
        "sql-query-to-model",
        null,
        2,
        1,
        ["basics"],
      ],
      ["viz", "Charts that get read", "A good chart is how your analysis gets read.", "data-visualization", null, 1, 2, ["python", "sql"]],
      ["product", "Product analytics", "Turn numbers into product decisions.", "product-analytics", null, 0, 3, ["viz"]],
      ["marketing", "Marketing analytics", "Measure what campaigns really bring in.", "marketing-analytics", null, 2, 3, ["viz"]],
    ]),
  },
  {
    id: "ai-engineer",
    title: "AI Engineer",
    tagline: "Build with machine learning and large language models.",
    description:
      "Start with Python data skills, learn to prompt models well, then train and evaluate classic ML models and finish by building real applications on top of LLMs.",
    icon: "smart_toy",
    grad: g("#7A4FD0", "#1B6FD0"),
    level: "Intermediate",
    outcomes: ["Prepare data for models", "Write prompts that work reliably", "Train and evaluate ML models", "Ship an LLM-powered app"],
    status: "published",
    updatedAt: SEEDED_AT,
    ...graph("ai-engineer", [
      ["pybasics", "Python basics", "Enough Python to read and write scripts comfortably.", null, null, 1, 0, []],
      ["data", "Preparing data", "Models are only as good as the data you prepare.", "python-data-analysis", null, 1, 1, ["pybasics"]],
      ["prompt", "Prompting models", "Get reliable results from language models fast.", "prompt-engineering", null, 0, 2, ["data"]],
      ["ml", "Classic machine learning", "Frame problems, pick models and evaluate them properly.", "applied-ml", null, 2, 2, ["data"]],
      ["llm", "LLM applications", "Put it together in a real LLM application.", "building-with-llms", null, 1, 3, ["prompt", "ml"]],
    ]),
  },
  {
    id: "product-designer",
    title: "Product Designer",
    tagline: "Research users, design systems and bring interfaces to life.",
    description:
      "Learn to understand users through research, build consistent interfaces with a design system, and add motion that makes products feel polished.",
    icon: "palette",
    grad: g("#E9A21B", "#D9534F"),
    level: "Beginner",
    outcomes: ["Plan and run user research", "Build a token-based design system", "Design meaningful motion"],
    status: "published",
    updatedAt: SEEDED_AT,
    ...graph("product-designer", [
      ["fund", "Design fundamentals", "Layout, hierarchy, colour and type: the basics every screen relies on.", null, null, 1, 0, []],
      ["ux", "User research", "Good design starts with knowing your users.", "ux-research", null, 0, 1, ["fund"]],
      [
        "visual",
        "Visual design and typography",
        "Spacing, contrast and type scales that make an interface easy to read.",
        null,
        null,
        2,
        1,
        ["fund"],
      ],
      [
        "system",
        "Design systems",
        "Design consistent screens that hand off cleanly.",
        "interface-design-systems",
        null,
        1,
        2,
        ["ux", "visual"],
      ],
      ["motion", "Motion design", "Motion makes an interface feel alive and clear.", "motion-design", null, 1, 3, ["system"]],
    ]),
  },
];

export const roadmaps = createCollection<LearningPath>("bxn-mock-paths", SEED_PATHS);

/** A node as older versions stored it: no `subtopics`, or sub-topics as their own nodes (`kind: "subtopic"`). */
type StoredNode = Omit<RoadmapNode, "subtopics"> & {
  subtopics?: RoadmapSubtopic[];
  kind?: "topic" | "subtopic";
  parentId?: string | null;
};

/** Bring stored roadmaps to the current shape: old sub-topic nodes fold into their topic's list, top to bottom. */
const normalize = (p: LearningPath): LearningPath => {
  const stored: StoredNode[] = p.nodes;
  const folded = stored.filter((n) => n.kind === "subtopic" && n.parentId).sort((a, b) => a.y - b.y || a.x - b.x);
  return {
    ...p,
    nodes: stored
      .filter((n) => n.kind !== "subtopic")
      .map(({ kind: _kind, parentId: _parentId, subtopics, ...n }) => ({
        ...n,
        subtopics: [
          ...(subtopics ?? []),
          ...folded
            .filter((f) => f.parentId === n.id)
            .map((f) => ({ id: f.id, title: f.title, summary: f.summary, courseId: f.courseId, lessonId: f.lessonId, videoUrl: null })),
        ],
      })),
  };
};

export const allPaths = () => roadmaps.all().map(normalize);

export const findPath = (id: string) => allPaths().find((p) => p.id === id);

export const publishedPaths = () => allPaths().filter((p) => p.status === "published");

/* ---------------- learner progress (nodes marked complete) ---------------- */

interface StoredPathProgress {
  userEmail: string;
  pathId: string;
  completed: string[];
}

export const pathProgress = createCollection<StoredPathProgress>("bxn-mock-path-progress", () => []);

const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

/** Marked topic and sub-topic ids that still exist on the roadmap. */
export const markedNodes = (email: string, path: LearningPath) => {
  const ids = new Set(path.nodes.flatMap((n) => [n.id, ...n.subtopics.map((sub) => sub.id)]));
  const saved = pathProgress.all().find((p) => same(p.userEmail, email) && p.pathId === path.id)?.completed ?? [];
  return saved.filter((id) => ids.has(id));
};

export const setNodeMarked = (email: string, pathId: string, nodeId: string, completed: boolean) => {
  const existing = pathProgress.all().find((p) => same(p.userEmail, email) && p.pathId === pathId);
  if (!existing) {
    if (completed) pathProgress.add({ userEmail: email, pathId, completed: [nodeId] });
    return;
  }
  const next = completed ? [...new Set([...existing.completed, nodeId])] : existing.completed.filter((id) => id !== nodeId);
  pathProgress.update(
    (p) => p === existing,
    (p) => ({ ...p, completed: next })
  );
};

/** A lesson id that exists in the course. */
export const isLessonOf = (courseId: string, lessonId: string) => lessonIdsOf(courseId).includes(lessonId);

/* ---------------- admin (F-012) ---------------- */

/** The editor's values of a stored roadmap. */
export const draftOf = (p: LearningPath): RoadmapDraftValues => ({
  title: p.title,
  tagline: p.tagline,
  description: p.description,
  icon: p.icon,
  grad: p.grad,
  level: p.level,
  outcomes: p.outcomes,
  nodes: p.nodes,
  edges: p.edges,
});

export const pathRow = (p: LearningPath): AdminPathRow => ({
  id: p.id,
  title: p.title || "Untitled roadmap",
  level: p.level,
  topics: p.nodes.length,
  links: p.edges.length,
  subtopics: p.nodes.reduce((sum, n) => sum + n.subtopics.length, 0),
  courses: new Set(p.nodes.flatMap((n) => [n, ...n.subtopics]).flatMap((n) => (n.courseId ? [n.courseId] : []))).size,
  learners: pathProgress.all().filter((x) => x.pathId === p.id && x.completed.length > 0).length,
  status: p.status,
  updatedAt: p.updatedAt,
});

export const pathDetail = (p: LearningPath): AdminPathDetail => ({ ...pathRow(p), draft: draftOf(p) });

const slugify = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48) || "roadmap";

/** A new roadmap; its id is the slug of its title (made unique). */
export const createPath = (draft: RoadmapDraftValues, status: RoadmapStatus): LearningPath => {
  const base = slugify(draft.title);
  let id = base;
  for (let i = 2; findPath(id); i++) id = `${base}-${i}`;
  const path: LearningPath = { id, ...draft, status, updatedAt: new Date().toISOString() };
  roadmaps.add(path);
  return path;
};

export const updatePath = (id: string, draft: RoadmapDraftValues, status: RoadmapStatus) =>
  roadmaps.update(
    (p) => p.id === id,
    (p) => ({ ...p, ...draft, status, updatedAt: new Date().toISOString() })
  );

/** Delete a roadmap and every learner's progress on it. */
export const deletePath = (id: string) => {
  roadmaps.remove((p) => p.id === id);
  pathProgress.remove((p) => p.pathId === id);
};

/** Test helper: back to the seeded roadmaps, no progress. */
export const resetMockPaths = () => {
  roadmaps.reset();
  pathProgress.reset();
};

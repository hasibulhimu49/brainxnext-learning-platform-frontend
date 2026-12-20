import { SEED_FAQS, SEED_PROJECTS } from "./careerContent";
import { lessonIdsOf } from "./curricula";
import { createCollection } from "./store";
import type { RoadmapDraftValues } from "@/schemas/roadmap";
import type { AdminPathDetail, AdminPathRow } from "@/types/admin";
import type {
  CareerProfile,
  InterviewQuestion,
  LearningPath,
  RoadmapEdge,
  RoadmapNode,
  RoadmapStatus,
  RoadmapSubtopic,
} from "@/types/path";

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
const seedRoadmaps = (): Omit<LearningPath, "career">[] => [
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

/** Interview practice questions of the seeded roadmaps (F-015): common, general questions for each job. */
const interview = (pathId: string, rows: [question: string, points: string[]][]): InterviewQuestion[] =>
  rows.map(([question, points], i) => ({ id: `${pathId}.q${i + 1}`, question, points }));

const SEED_INTERVIEWS: Record<string, InterviewQuestion[]> = {
  "backend-developer": interview("backend-developer", [
    [
      "What happens, step by step, when a client calls your REST API?",
      [
        "DNS and connection (TCP / TLS)",
        "Routing to a handler",
        "Validation and business logic",
        "Database call",
        "Status code and response body",
      ],
    ],
    [
      "What is the difference between PUT and PATCH?",
      ["PUT replaces the whole resource", "PATCH changes only the fields sent", "PUT is idempotent; PATCH may not be"],
    ],
    [
      "How would you find and fix a slow SQL query?",
      [
        "Measure first (EXPLAIN / query plan)",
        "Add or fix an index",
        "Avoid N+1 queries",
        "Select only the columns needed",
        "Check the fix with the same measurement",
      ],
    ],
    [
      "Explain generics in Java and why they are useful.",
      [
        "Type safety at compile time",
        "No casts in calling code",
        "One class or method for many types",
        "Wildcards: extends to read, super to write (PECS)",
      ],
    ],
    [
      "How do you keep a pull request easy to review?",
      ["Small and focused on one change", "Clear title and description of the why", "Tests included", "Clean commit history"],
    ],
    [
      "What is a database transaction, and when do you need one?",
      [
        "All-or-nothing group of changes",
        "ACID properties",
        "Example: moving money between two accounts",
        "Isolation levels affect what others see",
      ],
    ],
    [
      "Tell me about a bug you fixed that you are proud of.",
      ["Situation and impact", "How you found the cause", "The fix and how you tested it", "What you changed so it doesn't happen again"],
    ],
  ]),
  "data-analyst": interview("data-analyst", [
    [
      "What is the difference between WHERE and HAVING?",
      ["WHERE filters rows before grouping", "HAVING filters groups after aggregation", "HAVING can use aggregates like COUNT or SUM"],
    ],
    [
      "How do you handle missing values in a dataset?",
      ["Find out why they are missing", "Drop, fill or flag depending on the cause", "Check the effect on results", "Document the choice"],
    ],
    [
      "Sales dropped 20% last week. How would you investigate?",
      [
        "Check the data is correct first",
        "Break down by segment, channel and region",
        "Compare with the same period before",
        "Look for outside events or releases",
        "Share findings with a clear next step",
      ],
    ],
    [
      "When would you use a bar chart instead of a line chart?",
      ["Bars compare categories", "Lines show change over time", "Start bar axes at zero", "Keep it simple and labelled"],
    ],
    [
      "Explain an A/B test to someone who isn't technical.",
      [
        "Two versions shown to random groups",
        "One clear success measure",
        "Enough people and time before deciding",
        "Difference must be bigger than chance",
      ],
    ],
    [
      "What is the difference between a LEFT JOIN and an INNER JOIN?",
      ["INNER keeps only matching rows", "LEFT keeps every row of the left table", "Non-matches become NULL"],
    ],
  ]),
  "ai-engineer": interview("ai-engineer", [
    [
      "What is overfitting, and how do you prevent it?",
      [
        "Model learns noise in the training data",
        "Good on training, poor on new data",
        "Use validation or cross-validation",
        "Regularisation, simpler models, more data",
      ],
    ],
    [
      "How do you evaluate an LLM feature before shipping it?",
      ["A test set of real examples", "Clear pass / fail criteria", "Automatic checks plus human review", "Track cost and latency too"],
    ],
    [
      "Explain precision and recall with an example.",
      [
        "Precision: of the flagged, how many are right",
        "Recall: of the real cases, how many were found",
        "Trade-off depends on the cost of each mistake",
      ],
    ],
    [
      "How would you make a model's answers use your company's own documents?",
      [
        "Retrieval: search the documents for each question",
        "Put the relevant passages in the prompt",
        "Chunking and embeddings",
        "Cite sources and handle no-answer cases",
      ],
    ],
    [
      "Why split data into training, validation and test sets?",
      ["Train on one part", "Tune choices on validation", "Report on unseen test data", "Avoid leaking test data into training"],
    ],
    [
      "A prompt works 80% of the time. How do you improve it?",
      [
        "Collect the failures",
        "Give clearer instructions and examples",
        "Constrain the output format",
        "Re-test on the same set to measure the change",
      ],
    ],
  ]),
  "product-designer": interview("product-designer", [
    [
      "Walk me through your design process.",
      [
        "Understand the problem and the users",
        "Explore options and sketch",
        "Prototype and test with users",
        "Iterate and hand off",
        "Measure after launch",
      ],
    ],
    [
      "How do you run a user interview?",
      [
        "Clear goal for the session",
        "Open questions, not leading ones",
        "Ask about past behaviour, not wishes",
        "Take notes and look for patterns across interviews",
      ],
    ],
    [
      "What is a design system, and why use one?",
      [
        "Shared components and tokens",
        "Consistency across screens",
        "Faster design and development",
        "Documented rules for when to use what",
      ],
    ],
    [
      "How do you design for accessibility?",
      ["Enough colour contrast", "Keyboard access and visible focus", "Labels and readable text sizes", "Don't rely on colour alone"],
    ],
    [
      "A developer says your design is too hard to build. What do you do?",
      ["Understand the constraint", "Find what matters most to users", "Offer a simpler version", "Agree on a plan together"],
    ],
    [
      "How do you know a design worked after launch?",
      ["Define success measures up front", "Look at usage data", "Talk to users again", "Plan the next iteration"],
    ],
  ]),
};

/** Seeded salaries are made-up demo numbers, and the source says so; admins replace them with real figures. */
const SAMPLE_SALARY_SOURCE = "Sample figures for the demo, not real market data";

/**
 * Career information of the seeded roadmaps (F-014). Demand and months to job-ready are editorial
 * estimates to be confirmed; salaries are sample figures (labelled as such) until real ones are provided.
 */
const SEED_CAREERS: Record<string, Omit<CareerProfile, "interview" | "faqs" | "projects">> = {
  "backend-developer": {
    dayToDay:
      "You build the part of an app that users don't see: APIs, business logic and databases. A typical day mixes writing and reviewing code, fixing bugs, and agreeing with frontend developers on what the API returns.",
    demand: "high",
    workModes: ["office", "remote", "freelance"],
    jobReadyMonths: { min: 8, max: 12 },
    salary: {
      fresher: { min: 25_000, max: 40_000 },
      mid: { min: 60_000, max: 120_000 },
      senior: { min: 150_000, max: 300_000 },
    },
    salarySource: SAMPLE_SALARY_SOURCE,
    traits: ["logic", "build"],
  },
  "data-analyst": {
    dayToDay:
      "You turn raw data into answers. You clean tables, write SQL, build charts and dashboards, and explain what the numbers mean to the people who make decisions.",
    demand: "growing",
    workModes: ["office", "remote"],
    jobReadyMonths: { min: 6, max: 9 },
    salary: {
      fresher: { min: 25_000, max: 35_000 },
      mid: { min: 50_000, max: 90_000 },
      senior: { min: 120_000, max: 200_000 },
    },
    salarySource: SAMPLE_SALARY_SOURCE,
    traits: ["data", "people"],
  },
  "ai-engineer": {
    dayToDay:
      "You build products that use machine learning and language models: preparing data, choosing and evaluating models, writing prompts and wiring models into real applications. Much of the work is experimenting and measuring.",
    demand: "growing",
    workModes: ["office", "remote"],
    jobReadyMonths: { min: 10, max: 15 },
    salary: {
      fresher: { min: 35_000, max: 60_000 },
      mid: { min: 80_000, max: 150_000 },
      senior: { min: 200_000, max: 350_000 },
    },
    salarySource: SAMPLE_SALARY_SOURCE,
    traits: ["research", "data", "build"],
  },
  "product-designer": {
    dayToDay:
      "You decide how a product looks and works. You talk to users, sketch flows, design screens, keep a design system consistent and work closely with developers to ship it.",
    demand: "steady",
    workModes: ["office", "remote", "freelance"],
    jobReadyMonths: { min: 6, max: 10 },
    salary: {
      fresher: { min: 25_000, max: 40_000 },
      mid: { min: 50_000, max: 100_000 },
      senior: { min: 120_000, max: 250_000 },
    },
    salarySource: SAMPLE_SALARY_SOURCE,
    traits: ["visual", "people"],
  },
};

export const SEED_PATHS = (): LearningPath[] =>
  seedRoadmaps().map((p) => {
    const career = SEED_CAREERS[p.id];
    return {
      ...p,
      career: career
        ? { ...career, interview: SEED_INTERVIEWS[p.id] ?? [], faqs: SEED_FAQS[p.id] ?? [], projects: SEED_PROJECTS[p.id] ?? [] }
        : null,
    };
  });

/** v2 (F-015): the seeds gained career info, interview questions and sample salaries; older demo edits start over. */
export const roadmaps = createCollection<LearningPath>("bxn-mock-paths-v2", SEED_PATHS);

/** A node as older versions stored it: no `subtopics`, or sub-topics as their own nodes (`kind: "subtopic"`). */
type StoredNode = Omit<RoadmapNode, "subtopics"> & {
  subtopics?: RoadmapSubtopic[];
  kind?: "topic" | "subtopic";
  parentId?: string | null;
};

/**
 * Career info of a stored roadmap. Stored before F-014 (no `career` key): a seeded roadmap gets its seed;
 * stored before F-015 (no `interview`) or F-016 (no `faqs` / `projects`): a seeded roadmap gets its seeded lists.
 * An explicit null stays null, and a list the admin emptied stays empty.
 */
type StoredCareer = Omit<CareerProfile, "interview" | "faqs" | "projects"> &
  Partial<Pick<CareerProfile, "interview" | "faqs" | "projects">>;

const normalizeCareer = (id: string, c: StoredCareer | null | undefined): CareerProfile | null => {
  const seed = SEED_PATHS().find((p) => p.id === id)?.career ?? null;
  if (c === undefined) return seed;
  return c
    ? {
        ...c,
        interview: c.interview ?? seed?.interview ?? [],
        faqs: c.faqs ?? seed?.faqs ?? [],
        projects: c.projects ?? seed?.projects ?? [],
      }
    : null;
};

/** Bring stored roadmaps to the current shape: old sub-topic nodes fold into their topic's list, top to bottom. */
const normalize = (p: LearningPath): LearningPath => {
  const stored: StoredNode[] = p.nodes;
  const folded = stored.filter((n) => n.kind === "subtopic" && n.parentId).sort((a, b) => a.y - b.y || a.x - b.x);
  return {
    ...p,
    // stored before F-014 (no career), F-015 (no interview questions) or F-016 (no questions and projects)
    career: normalizeCareer(p.id, (p as Partial<LearningPath>).career),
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
  career: p.career,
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

/** Ids that are routes of their own under /paths (F-014: /paths/find, F-016: /paths/compare). */
const RESERVED_IDS = new Set(["find", "compare"]);

/** A new roadmap; its id is the slug of its title (made unique, never a reserved one). */
export const createPath = (draft: RoadmapDraftValues, status: RoadmapStatus): LearningPath => {
  const base = slugify(draft.title);
  let id = base;
  for (let i = 2; findPath(id) || RESERVED_IDS.has(id); i++) id = `${base}-${i}`;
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

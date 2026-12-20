import type { CareerFaq, CareerProject, RoadmapLevel } from "@/types/path";

/*
 * Common questions and project ideas of the seeded roadmaps (F-016). A first draft written for the demo:
 * honest, no promises of a job and no claims about employers. To be reviewed by the team before launch.
 */

const faqs = (pathId: string, rows: [question: string, answer: string][]): CareerFaq[] =>
  rows.map(([question, answer], i) => ({ id: `${pathId}.f${i + 1}`, question, answer }));

const projects = (pathId: string, rows: [title: string, level: RoadmapLevel, summary: string, skills: string[]][]): CareerProject[] =>
  rows.map(([title, level, summary, skills], i) => ({ id: `${pathId}.p${i + 1}`, title, level, summary, skills }));

/** Asked about every tech career; the same honest answer fits each roadmap. */
const TOO_LATE: [string, string] = [
  "Is it too late to start if I'm about to graduate, or already working?",
  "No. Many people start in their final year or after a few years in another job. What you already know (communicating, meeting deadlines, knowing an industry) still counts. It takes steady weekly practice, not an early start. Use the skill check on this page to skip what you already know.",
];

export const SEED_FAQS: Record<string, CareerFaq[]> = {
  "backend-developer": faqs("backend-developer", [
    [
      "Do I need a CSE degree to become a backend developer?",
      "No. A degree helps with some employers, but many backend developers studied something else. What you are judged on is whether you can build and explain a working API. Projects you can show and talk through matter more than the name of your degree.",
    ],
    [
      "Do I need to be very good at maths?",
      "Not for most backend work. You need clear, step-by-step thinking and basic arithmetic. Heavier maths only matters in special areas such as graphics, cryptography or machine learning.",
    ],
    [
      "Will AI tools replace backend developers?",
      "AI tools already write a lot of routine code, and that will grow. Someone still has to decide what to build, check that it is correct and safe, and fix it when it breaks. Learn the fundamentals well and use the tools; people who understand what the code does are the ones who use them best.",
    ],
    TOO_LATE,
    [
      "Which language should I learn first?",
      "The one this roadmap teaches. The ideas (HTTP, databases, authentication, testing) are the same in every language, and a second language is quick to pick up once the first one is solid. Switching early is what slows people down.",
    ],
  ]),
  "data-analyst": faqs("data-analyst", [
    [
      "Do I need a statistics or CSE degree to become a data analyst?",
      "No. Analysts come from business, economics, engineering and many other subjects. You need to be comfortable with SQL, spreadsheets, basic statistics and explaining what you found. Those can all be learned here.",
    ],
    [
      "How much maths and statistics do I really need?",
      "Less than most people fear. Averages, percentages, distributions, and knowing when a difference is real or just noise cover most day-to-day work. You can go deeper later if you move towards data science.",
    ],
    [
      "Do I have to learn programming?",
      "SQL, yes: it is the core tool. Python is useful and worth learning after SQL, but plenty of analyst work is done with SQL, spreadsheets and a dashboard tool.",
    ],
    TOO_LATE,
    [
      "Will AI tools replace data analysts?",
      "AI tools can write queries and draw charts quickly. They can't know which question matters to the business, whether the data can be trusted, or how to convince a manager to act. Those parts of the job are growing, not shrinking.",
    ],
  ]),
  "ai-engineer": faqs("ai-engineer", [
    [
      "Do I need a master's degree or a PhD to work in AI?",
      "For research roles, often yes. For AI engineering (building products with existing models) no: it is mostly software engineering plus knowing how models behave and how to evaluate them. This roadmap is for the second kind.",
    ],
    [
      "How much maths do I need?",
      "Enough to understand what a model is doing: basic linear algebra, probability and statistics. You don't need to derive the algorithms by hand to build good products, but you can't skip the basics either.",
    ],
    [
      "Do I need an expensive computer or GPU?",
      "Not to start. Most learning and many real products use hosted models and free or low-cost cloud notebooks. A normal laptop is enough for this roadmap.",
    ],
    [
      "Can I start here with no coding experience?",
      "It is a hard place to start. This roadmap assumes you can already write code. If you can't yet, begin with a beginner roadmap and come back; you'll move much faster.",
    ],
    [
      "The field changes every month. Will what I learn go out of date?",
      "Tools and model names change fast. The fundamentals (data, evaluation, prompting, building reliable software around a model) change slowly. Put most of your time into those, and treat any single tool as replaceable.",
    ],
  ]),
  "product-designer": faqs("product-designer", [
    [
      "Do I need to be good at drawing?",
      "No. Product design is about solving problems for users: flows, layout, clear wording. You need a good eye, which comes with practice and feedback, not the ability to illustrate.",
    ],
    [
      "Do I need a design degree?",
      "No. Employers and clients look at your portfolio: a few projects that show the problem, your thinking and the result. Where you studied matters far less.",
    ],
    [
      "Do designers need to code?",
      "No, but knowing how the web and apps are built makes your designs easier to build and makes working with developers smoother. Basic HTML and CSS is plenty.",
    ],
    TOO_LATE,
    [
      "Will AI tools replace designers?",
      "AI tools can produce screens quickly. They don't talk to users, weigh trade-offs or know your product's goals. Designers who use the tools to explore faster, and can explain why one option is better, stay valuable.",
    ],
  ]),
};

export const SEED_PROJECTS: Record<string, CareerProject[]> = {
  "backend-developer": projects("backend-developer", [
    [
      "To-do list API",
      "Beginner",
      "A REST API to create, list, update and delete tasks, stored in a database. Add input validation and clear error messages.",
      ["REST", "CRUD", "SQL", "Validation"],
    ],
    [
      "Blog API with login",
      "Intermediate",
      "Users sign up, log in and write posts; others comment. Only the author can edit a post. Add paging and a few automated tests.",
      ["Authentication", "Permissions", "Pagination", "Testing"],
    ],
    [
      "Online shop backend",
      "Advanced",
      "Products, a cart, orders and stock that never goes below zero when two people buy at once. Cache the product list, write an API guide and deploy it.",
      ["Transactions", "Caching", "API docs", "Deployment"],
    ],
  ]),
  "data-analyst": projects("data-analyst", [
    [
      "Explore a public dataset",
      "Beginner",
      "Pick an open dataset (cricket scores, exam results, prices). Clean it in a spreadsheet and answer five questions with charts.",
      ["Data cleaning", "Spreadsheets", "Charts"],
    ],
    [
      "Sales dashboard",
      "Intermediate",
      "Load a sample shop's orders into a database, write the SQL for revenue, top products and repeat customers, and build a one-page dashboard.",
      ["SQL", "Joins", "Dashboards", "KPIs"],
    ],
    [
      "A/B test report",
      "Advanced",
      "Take the results of a two-version experiment, check whether the difference is real, and write a one-page recommendation a manager can act on.",
      ["Statistics", "Hypothesis testing", "Storytelling"],
    ],
  ]),
  "ai-engineer": projects("ai-engineer", [
    [
      "Spam message classifier",
      "Beginner",
      "Train a simple model to tell spam from normal messages, and measure how often it is right and where it fails.",
      ["Python", "Classification", "Evaluation"],
    ],
    [
      "Ask-your-notes chatbot",
      "Intermediate",
      "A chatbot that answers questions from your own notes or PDFs by finding the right passage first, and says so when it doesn't know.",
      ["Embeddings", "Retrieval", "Prompting"],
    ],
    [
      "Support assistant with an evaluation set",
      "Advanced",
      "An assistant for a made-up company's help pages, with a test set of questions, a score you track as you change it, and limits on cost and response time.",
      ["Evaluation", "Guardrails", "Monitoring", "Deployment"],
    ],
  ]),
  "product-designer": projects("product-designer", [
    [
      "Redesign one screen",
      "Beginner",
      "Take one screen of an app you use every day. List what is confusing, redesign it, and show before and after with your reasons.",
      ["Layout", "Typography", "Critique"],
    ],
    [
      "Food-ordering app flow",
      "Intermediate",
      "Design the path from opening the app to a placed order: sketches, wireframes, polished screens and a clickable prototype tested with three people.",
      ["User flows", "Wireframes", "Prototyping", "Usability testing"],
    ],
    [
      "Design system and case study",
      "Advanced",
      "Build a small design system (colours, type, buttons, forms) and use it for a full product. Write it up as a case study: problem, process, result.",
      ["Design systems", "Components", "Case study"],
    ],
  ]),
};

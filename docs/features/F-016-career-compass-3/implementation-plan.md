# F-016 — Implementation plan

**Status:** Approved 2026-12-20

> Do not start coding until this plan is approved.

## 1. Requirement

Three additions to Career Compass (see [feature.md](feature.md)):

- a compare page for two or three roadmaps;
- common questions on each roadmap;
- project ideas on each roadmap;
- admin fields for the last two.

"Explain each match" from the idea list is **not** in this plan: the quiz result already shows "Because you said…" with the person's own answers (F-014).

## 2. Existing architecture and patterns to reuse

- F-014: `CareerCard` rows, `lib/career.ts` (`rangeText`, `salaryRows`), `DEMAND_LABELS`, `WORK_MODE_LABELS`, `careerSchema`, the mock's `SEED_CAREERS` and `normalizeCareer` backfill.
- F-015: `InterviewQuestionsField` as the pattern for an editable, reorderable list in the Career card; `careerStore` hours; `weeksAt`.
- `usePaths`, `usePathSteps` (course count, hours, free count), `useRoadmap` totals.
- `?a=` on the quiz as the pattern for state kept in the URL.
- Native `<details>` as on `LegalPage` for the questions (no new dependency).

## 3. Backend API dependencies

No new endpoints.

| Endpoint | Change | Response type | Error codes handled |
| -------- | ------ | ------------- | ------------------- |
| `GET /paths`, `GET /paths/:id`, `/admin/paths` | `career.faqs: CareerFaq[]` and `career.projects: CareerProject[]` (provisional, like `interview`) | `LearningPath` | as before |

- `CareerFaq = { id: string; question: string; answer: string }`
- `CareerProject = { id: string; title: string; level: RoadmapLevel; summary: string; skills: string[] }`

The mock reads older stored roadmaps (no `faqs` / `projects`) with their seed values, as it already does for `interview`. No storage key change.

## 4. Affected frontend features

- New route `/paths/compare`.
- `/paths/find` result, `/paths`, `/paths/:pathId`: links into compare.
- `/paths/:pathId`: two new sections, placed **below the roadmap grid**, so the skill tree stays near the top (the F-014 lesson: a tall card above the tree broke `e2e/roadmap.spec.ts`).
- Admin roadmap editor: two new lists in the Career card.

## 5. State ownership

| State | Owner | Why |
| ----- | ----- | --- |
| Roadmaps, courses | TanStack Query (existing keys) | Server state |
| Roadmaps being compared | URL (`?ids=`) | Shareable; no store |
| Hours a week for the "at your pace" row | `careerStore` (existing, read only) | Already owned there |
| Editor lists | React Hook Form (`career.faqs`, `career.projects`) | Form fields |

## 6. Routing

- `paths/compare` (public, lazy), declared before `paths/:pathId`.
- `compare` joins `find` in the mock's reserved roadmap ids.

## 7. Validation

- `careerSchema.faqs`: up to 8; question ≤ 160; answer ≤ 600; unique ids.
- `careerSchema.projects`: up to 6; title ≤ 80; summary ≤ 300; level one of the three; up to 5 skills, each ≤ 40; unique ids.
- Publish: every question needs a question and an answer; every project needs a title and a summary. Messages point at the field, as for interview questions.
- `isBlankCareer` also checks the two lists. `?ids=` keeps only known published ids, without duplicates, at most three.

## 8. Files

| File | Change |
| ---- | ------ |
| `src/types/path.ts` | `CareerFaq`, `CareerProject`, two fields on `CareerProfile` |
| `src/constants/career.ts` | new limits |
| `src/schemas/roadmap.ts` (+ test) | list rules, publish rules, `emptyCareer`, `isBlankCareer` |
| `src/api/mock/db/paths.ts` (+ test) | seeded questions and projects for the 4 roadmaps, backfill, reserved id `compare` |
| `src/lib/careerCompare.ts` (+ test) | parse / format `ids`, build the rows |
| `src/pages/paths/CareerCompare.tsx` (+ test) | the compare page (data wrapper + view) |
| `src/components/roadmap/CompareTable.tsx`, `ComparePicker.tsx` | table and roadmap pickers |
| `src/components/roadmap/CareerFaqs.tsx`, `CareerProjects.tsx` | roadmap page sections |
| `src/pages/paths/PathDetail.tsx`, `Paths.tsx`, `CareerFinder.tsx`, `CareerCard.tsx` | sections and links |
| `src/components/admin/roadmap-editor/FaqsField.tsx`, `ProjectsField.tsx`, `CareerDetailsCard.tsx`, `AdminRoadmapEditor.tsx` | editor lists and error paths |
| `src/routes/AppRoutes.tsx`, `index.html` (icons, if a new one is needed) | route, icons |
| `e2e/career.spec.ts`, `e2e/smoke.spec.ts` | flow, new route |
| docs (`F-016`, README index, `CLAUDE.md` layout list) | docs |

## 9. Testing

- **Unit:** `ids` parsing (unknown, draft, duplicate, more than three); row building with missing values and salary without a source; schema limits and publish rules; mock backfill for stored roadmaps.
- **Component:** compare page (two and three columns, add / remove, fewer than two, "—" for missing values, pace row with and without hours); questions open and close; projects grouped by level; sections hidden when empty; quiz result "Compare these"; admin add / edit / delete / reorder and publish errors.
- **End-to-end:** quiz → "Compare these" → open a roadmap → see questions and projects; smoke test for `/paths/compare` (desktop and mobile).
- `npm run typecheck && npm run lint && npm test`, then the full e2e run.

## 10. Risks and decisions for approval

1. **Two more provisional fields on `career`** (`faqs`, `projects`). Same approach as `interview` in F-015: no new endpoint, and the backend docs win when they arrive.
2. **Seeded answers and project ideas are written by me** for the demo. They avoid promises and employer claims, but the team should review them before launch.
3. **Placement:** new sections go below the roadmap, not above it.
4. **Scope:** Bangla, "Not sure" quiz answers, glossary, switcher page and job-ready checklist are left for later features.
5. No new dependency. No Figma design.

## 11. As built (2026-12-20)

- **Files:** the seeded questions and projects live in `src/api/mock/db/careerContent.ts`. The two admin lists share `CareerListField` (add, reorder, delete). There is no separate `ComparePicker`: the page uses one "Add a career" select and a ✕ on each column.
- **Compare rows:** built by `compareRows` from the roadmaps and the course catalog (`linkedCourses`), without `usePathSteps`, so the table is one pure function. A "Salary source" row is shown with the salary rows.
- **Order on the roadmap page:** "Projects to build", then "Common questions", both below the roadmap.
- **Icons:** `compare_arrows` added to `icon_names`.
- **Mock storage:** no key change; older stored roadmaps get the seeded lists when the field is missing.


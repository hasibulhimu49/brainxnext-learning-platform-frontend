# F-014 — Implementation plan

**Status:** Approved 2026-12-19, with the recommended decisions (no seeded salary, no helpline link yet)

> Do not start coding until this plan is approved.

## 1. Requirement

Add a career quiz at `/paths/find`, a "not sure?" banner on `/paths`, an "About this career" card on `/paths/:pathId`, and a "Career" card in the admin roadmap editor (see [feature.md](feature.md)). This is phase 1 (the MVP) of the Career Compass idea.

## 2. Existing architecture and patterns to reuse

- Roadmaps (F-008/F-012):
  - `types/path.ts`, `api/mock/db/paths.ts` (seeds, `normalize`, `createPath`), `routes/paths.ts`, `routes/admin.ts`
  - `pathService`, `queries/paths.ts` (`usePaths`)
  - `hooks/usePathSteps.ts` (`totalHours`, reused for the time estimate)
- Pages:
  - `Paths.tsx` and `PathDetail.tsx` (`HeroBand`, `card`, pills)
  - `QueryStatus` for loading and error
  - `usePageTitle`
- Admin editor:
  - `AdminRoadmapEditor.tsx` (React Hook Form + `roadmapDetailsSchema`)
  - `EditorCard`, `ChipGroup`, `Input`, `Label`, `Textarea`, `FieldError` (same layout as `RoadmapDetailsCard`)
- `formatTaka` for ৳ amounts, and `plural`.

## 3. Backend API dependencies

No backend docs exist. No new endpoints are added; the existing provisional ones carry one more field.

| Endpoint | Request | Response type (`src/types`) | Error codes handled |
| -------- | ------- | --------------------------- | ------------------- |
| `GET /paths`, `GET /paths/:id` (changed) | — | `LearningPath` + `career: CareerProfile \| null` | as before |
| `POST`, `PATCH /admin/paths[/:id]` (changed) | draft now includes `career` | as before | `VALIDATION_ERROR` (career rules) |

Provisional shape (in `types/path.ts`):

```ts
type CareerTrait = "logic" | "build" | "visual" | "data" | "people" | "research";
type CareerDemand = "high" | "growing" | "steady";
type WorkMode = "office" | "remote" | "freelance";
interface MonthlyRange { min: number; max: number }        // ৳ per month
interface CareerProfile {
  dayToDay: string;
  demand: CareerDemand | null;
  workModes: WorkMode[];
  jobReadyMonths: { min: number; max: number } | null;
  salary: { fresher: MonthlyRange | null; mid: MonthlyRange | null; senior: MonthlyRange | null };
  salarySource: string;
  traits: CareerTrait[];
}
```

`normalize` in the mock reads old stored roadmaps without `career` as `career: null`, so nothing breaks.

## 4. Affected frontend features

- `/paths`: a banner above the grid.
- `/paths/:pathId`: a career card between the hero and the roadmap. The tree, drawer, progress and cart are unchanged.
- Admin roadmap editor: a new "Career" card under "Details". The save and publish flows stay the same and include `career`.
- Mock seeds: the four roadmaps get `dayToDay`, `demand`, `workModes`, `jobReadyMonths` and `traits`. **Salary stays null** until real figures are provided.

## 5. State ownership

| State | Owner | Why |
| ----- | ----- | --- |
| Roadmaps incl. `career` | TanStack Query (`usePaths`, `usePath`) | Server state, existing keys |
| Quiz answers | URL search param `a` (`useSearchParams`) | Survives refresh, can be shared, Back works |
| Current question | Derived from the number of answers in `a` | Nothing extra to store |
| Matches | Derived on render (`lib/careerMatch.ts`) | Computed, never stored |
| Editor career fields | React Hook Form (same form as the details) | Form fields |

Nothing is added to Zustand.

## 6. Routing

- New public route `paths/find` → `CareerFinder` (lazy), in `PublicLayout`. React Router ranks a static segment above `:pathId`, so it doesn't clash.
- The mock's `createPath` treats `find` as taken, so a roadmap can never get that id.
- `/paths/find?a=0.2.1…` holds one option index per answered question. An invalid or too-long value is ignored, and the quiz restarts.
- Navbar unchanged: the URL is under `/paths`, so "Roadmaps" stays active.

## 7. Validation

- `src/schemas/roadmap.ts`: `roadmapDetailsSchema` gains `career` (nullable):
  - lengths: `dayToDay` ≤ 600 characters, `salarySource` ≤ 160 characters;
  - salary and month values are whole numbers ≥ 0, with min ≤ max;
  - `traits` has at most 3 items, with no duplicates.
- Publish schema adds one rule: any salary range filled → "Add where the salary figures come from" on `career.salarySource`.
- The answers in the quiz URL are checked by `parseAnswers` in `lib/careerMatch.ts`. Anything invalid is discarded.

## 8. Files

| File | Change |
| ---- | ------ |
| `src/types/path.ts` | `CareerProfile` and the related types, `career` on `LearningPath` |
| `src/constants/career.ts` | questions, options, traits, labels for traits, demand and work modes, limits |
| `src/lib/career.ts` | `hasCareerInfo`, `salaryRows`, `rangeText` (helpers for the career card) |
| `src/lib/careerMatch.ts` (+ test) | parse answers, score roadmaps, pick top 3, reasons, weeks estimate |
| `src/schemas/roadmap.ts` (+ test) | career fields and the salary-source rule |
| `src/api/mock/db/paths.ts` (+ test) | seeds with career data (no salary), `normalize`, reserved `find` |
| `src/pages/paths/CareerFinder.tsx` (+ test) | data wrapper (`usePaths` + `QueryStatus`) and view: intro, question, result |
| `src/components/roadmap/CareerQuestion.tsx` | one question: options as large radio buttons, progress bar, Back |
| `src/components/roadmap/CareerMatchCard.tsx` | one result: icon, title, label, reasons, estimate, "Open roadmap" |
| `src/components/roadmap/CareerCard.tsx` | "About this career" on the roadmap page |
| `src/pages/paths/Paths.tsx`, `PathDetail.tsx` (+ tests) | banner; career card |
| `src/components/admin/roadmap-editor/CareerDetailsCard.tsx` | admin fields (placed below the skill tree, so the canvas stays near the top) |
| `src/pages/admin/AdminRoadmapEditor.tsx` | render the card, include `career` in the draft |
| `src/routes/AppRoutes.tsx` | `paths/find` route |
| `index.html` | new icons (e.g. `explore`, `quiz`, `work`, `trending_up`, `schedule`, `payments`) |
| `e2e/career.spec.ts`, `e2e/smoke.spec.ts` | quiz flow; new route in smoke |
| `docs/features/F-014-*`, `docs/features/README.md`, `CLAUDE.md` (layout line) | docs |

## 9. Testing

- **Unit:**
  - `careerMatch`: scoring, ties broken by roadmap order, roadmaps without traits excluded, level fit, reasons, weeks estimate, invalid answers.
  - Schemas: salary without a source blocks publish, min > max, more than 3 traits.
  - Mock: old roadmaps normalise to `career: null`, `find` is reserved.
- **Component:**
  - Quiz: answer all questions, see 3 matches, Back, Retake, refresh with `?a=` shows the result.
  - No-match state.
  - Career card hides empty rows and shows salary only with a source.
  - `/paths` banner links to the quiz.
  - Admin: edit career fields; a publish error appears on the source field.
- **End-to-end:**
  - From `/paths` banner → quiz → result → open roadmap → career card visible.
  - Smoke test for `/paths/find`.
- `npm run typecheck && npm run lint && npm test && npm run test:e2e`.

## 10. Risks and decisions for approval

1. **Provisional data shape.** `career` is added to the mock roadmap endpoints without backend docs, the same stated exception as F-012. Approve?
2. **No salary in the seeds.** I recommend shipping without salary figures rather than inventing them. The row appears once an admin enters a range and its source. Or would you rather have sample figures, labelled "Sample"?
3. **Quiz questions are in the frontend.** Changing a question needs a deploy. Admins control which roadmaps match, through the traits. Moving the questions to the server can come later.
4. **Helpline link.** It is left out until the team gives verified contact details.
5. **No Figma design.** Styling follows `/paths` and the existing cards.
6. **No new dependency.**

## 11. As built (2026-12-19)

- The constants are in `constants/career.ts`, not `careerQuiz.ts`, and the card helpers are in `lib/career.ts`, so that component files only export components.
- The admin "Career" card sits **below** the skill tree. Above it, it pushed the canvas off screen and broke the editor's drag-and-drop e2e test, and the tree is the main work on that page.
- On `/paths/:pathId` the "All roadmaps" link moved above the career card, so it stays the first thing on the page.
- `?a=` is checked by `parseAnswers` instead of a Zod schema; it's a list of single digits.
- One icon was added to `index.html`: `explore`. The others (`trending_up`, `business_center`, `schedule`, `payments`, `replay`, `route`, `volunteer_activism`) already existed.

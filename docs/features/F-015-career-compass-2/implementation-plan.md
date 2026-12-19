# F-015 — Implementation plan

**Status:** Approved 2026-12-19: browser storage (careerStore), no mentors, stories or job board

> Do not start coding until this plan is approved.

## 1. Requirement

Phases 2 and 3 of Career Compass (see [feature.md](feature.md)):

- skill check;
- goal, skill gap and weekly plan;
- interview practice;
- Next AI career replies;
- Home section and dashboard card.

## 2. Existing architecture and patterns to reuse

- F-012:
  - `useRoadmap` (states, facts)
  - `useSetNodeComplete` and the progress endpoint
  - `lib/roadmap.ts`: `orderedNodes`, `parentsOf`, `isNodeDone`, `isSubtopicDone`
  - `NodeDrawer` dialog styling
- F-014:
  - `CAREER_QUIZ` hours options, `career` on `LearningPath`
  - `CareerDetailsCard` in the editor
  - `careerMatch.weeksAt`
- `usePathSteps` (course hours), `useCourses`.
- `shopStore` as the pattern for a persisted, client-only Zustand store.
- F-005: `assistant.ts` mock `answer()` and `ASSISTANT_STARTERS`.
- Dashboard and Home section layouts. `Dialog` from `components/ui`. Sortable list from the sub-topic editor (`NodePanel`) for reordering questions.

## 3. Backend API dependencies

No new endpoints.

| Endpoint | Change | Response type | Error codes handled |
| -------- | ------ | ------------- | ------------------- |
| `PUT /me/paths/:id/progress` | none; called once per item in learning order by the skill check | `RoadmapProgress` | `VALIDATION_ERROR` (shown in the dialog), `401` |
| `GET /paths/:id`, `/admin/paths` | `career.interview: InterviewQuestion[]` (provisional) | `LearningPath` | as before |
| `POST /assistant/chat` | new mock answers only | `AssistantReply` | as before |

`InterviewQuestion = { id: string; question: string; points: string[] }`. The mock reads old roadmaps (no `interview`) as `[]`.

## 4. Affected frontend features

- `/paths/:pathId`: skill-check button, goal card, skill-gap line, links to "Weekly plan" and "Interview practice".
- New routes: `/paths/:pathId/plan` and `/paths/:pathId/interview`.
- `/dashboard`: career card. `/`: new section.
- Next AI: one starter and new mock answers.
- Admin editor: interview questions in the Career card.

## 5. State ownership

| State | Owner | Why |
| ----- | ----- | --- |
| Roadmap, progress, courses | TanStack Query (existing keys) | Server state |
| Goal roadmap id, hours a week, date set, last quiz answers | **New Zustand store `careerStore`** (persisted as `bx-career`) | Client-only until the backend has an endpoint. The same exception as `shopStore` (F-004). It is cleared on sign-out and when another user signs in. |
| Skill-check ticks before saving | Local state in the dialog | Unsaved form |
| Weekly plan, skill gap | Derived on render (`lib/careerPlan.ts`) | Computed |
| Interview: current question, revealed, ratings | Local state | Page-only, not saved |
| Editor interview questions | React Hook Form (`career.interview`) | Form fields |

## 6. Routing

- `paths/:pathId/plan` and `paths/:pathId/interview` (public, lazy). Guests see a login prompt on the plan page; interview practice works for guests.
- Drafts and unknown ids show the existing "Roadmap not found".
- The mock already reserves `find`. Nothing else is needed, because the new routes sit under an id.

## 7. Validation

- `careerSchema.interview`:
  - up to 15 questions;
  - each question ≤ 200 characters;
  - 1–5 points, each ≤ 160 characters;
  - unique ids.
- Publish: every question needs text and at least one point.
- Store values are checked on load (hours must be one of the quiz options, and the goal id a string). Bad data resets to empty.

## 8. Files

| File | Change |
| ---- | ------ |
| `src/types/path.ts` | `InterviewQuestion`, `career.interview` |
| `src/schemas/roadmap.ts` (+ test) | interview rules |
| `src/api/mock/db/paths.ts` (+ test) | seeded questions (6–8 per roadmap), normalise old data |
| `src/stores/careerStore.ts` (+ test) | goal, hours, set date, last answers; reset on sign-out |
| `src/queries/auth.ts` | `watchSessionChanges` also clears `careerStore` |
| `src/lib/careerPlan.ts` (+ test) | skill-check closure (item + prerequisites in order), topic hours, skill gap, weeks packing |
| `src/components/roadmap/SkillCheckDialog.tsx` | the "I know this" checklist and sequential save |
| `src/components/roadmap/GoalCard.tsx` | make it my goal, hours, skill gap, plan and interview links |
| `src/pages/paths/PathPlan.tsx` (+ test) | weekly plan |
| `src/pages/paths/InterviewPractice.tsx` (+ test) | practice flow |
| `src/pages/paths/PathDetail.tsx`, `CareerFinder.tsx` | goal card and skill check; the quiz saves its answers and hours to the store |
| `src/components/learner/CareerPathCard.tsx`, `src/pages/dashboard/Dashboard.tsx` (+ test) | dashboard card |
| `src/components/marketing/CareerHelpSection.tsx`, `src/pages/Home.tsx` | Home section |
| `src/api/mock/routes/assistant.ts` (+ test), `src/constants/assistant.ts` | career and distress replies, starter |
| `src/components/admin/roadmap-editor/InterviewQuestionsField.tsx`, `CareerDetailsCard.tsx`, `AdminRoadmapEditor.tsx` | editor fields and error paths |
| `src/routes/AppRoutes.tsx`, `index.html` (icons) | routes, icons |
| `e2e/career.spec.ts`, `e2e/smoke.spec.ts` | flows, new routes |
| docs (`F-015`, README index, `CLAUDE.md` state owners and layout) | docs |

## 9. Testing

- **Unit:**
  - Closure and ordering for the skill check (sub-topics, shared prerequisites).
  - Topic hours and the 2-hour estimate; week packing (a long topic spans weeks); re-packing from today; skill gap.
  - Store: persisting, invalid data, reset on sign-out.
  - Interview schema.
  - Assistant replies (career, distress, existing replies unchanged).
- **Component:**
  - Skill check: ticking a topic ticks its prerequisites, saving updates the states, an error is shown.
  - Goal card: set a goal and hours; the skill-gap text.
  - Plan page: weeks, guest, not the goal.
  - Interview: reveal, rate, summary, no questions.
  - Dashboard card with and without a goal.
  - Home section links.
  - Admin: add, edit and delete a question; publish error.
- **End-to-end:**
  - As a student: quiz → set goal → skill check → plan → dashboard shows this week.
  - Interview practice as a guest.
  - Smoke test for the new routes.

## 10. Risks and decisions for approval

1. **Goal and plan stored in the browser** (`careerStore`), not on the account. The alternative is new provisional mock endpoints (`GET/PUT /me/career`), which CLAUDE.md doesn't allow without the backend docs. Recommended: browser storage, cleared on sign-out.
2. **"I know this" = completed**, through the existing endpoint, with no separate "known" state. This is simpler and keeps one progress model. The trade-off is that it is shown as "Completed".
3. **2-hour estimate** for topics without a whole course. This is a guess and is labelled as one in the UI.
4. **No mentors, alumni stories or job board.** Building them empty, or with made-up content, would mislead. They can be added when real content exists.
5. **Size.** Built in this order, each step tested: skill check and goal → plan and dashboard → interview (admin and learner) → Next AI and Home.
6. No new dependency. No Figma design.

## 11. As built (2026-12-19)

- **Weekly plan:** it always starts from today (`weeklyPlan(topics, hours, today)`); the goal's `setAt` is stored but not used for the weeks. This is simpler, and it is what "re-pack from today" means in practice.
- **Self-harm replies:** Next AI's demo answer to self-harm messages gives the national emergency number 999. The emotional-support helpline is still open (F-014).
- **Store reset:** `careerStore` resets on sign-out and on session expiry, not on sign-in. A guest's quiz answers and pace carry over after logging in, which the e2e flow relies on.
- **Files:** `useCareerPlan` (hook), `HoursPicker` (shared by the goal card and the plan page), `CareerPathCard` (dashboard), `CareerHelpSection` (Home), `InterviewQuestionsField` (admin). `hoursOf` is now exported from `usePathSteps`.
- **Placement:**
  - The goal card sits under the career card on `/paths/:pathId`.
  - The dashboard card is first in the left column.
  - The Home section comes between Courses and Notes.
- **Admin:** the editor drops blank key-point lines before validating.
- **Icons:** none added. `thumb_up` isn't in the icon set, so `task_alt` is used.

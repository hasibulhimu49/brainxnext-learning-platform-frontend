# F-015 — Testing

## Automated

| Level | File | What it covers |
| ----- | ---- | -------------- |
| Unit (Vitest) | `src/lib/careerPlan.test.ts` | prerequisite and dependent closure; save order (prerequisites first, checklists through sub-topics, removals last); learned topics can't be unticked; topic hours (course, sub-topics, 2-hour estimate, lesson links); remaining topics; week packing with carry-over |
| Unit (Vitest) | `src/stores/careerStore.test.ts` | one goal, pace, last quiz, persisted; invalid stored data dropped; reset on sign-out, not on sign-in |
| Unit (Vitest) | `src/schemas/roadmap.test.ts` | interview questions: drafts may be unfinished, publish needs text and a point; limits; unique ids |
| Unit (Vitest) | `src/api/mock/routes/assistant.test.ts` | career replies link to the quiz and roadmaps; distress replies; self-harm gives 999; course replies unchanged |
| Component (RTL) | `src/pages/paths/CareerCompass2.test.tsx` | goal card for guests and students; skill gap text; skill-check ticks and saves; plan page states and weeks; interview practice flow; dashboard card with, without and with a missing goal; Home section |
| Component (RTL) | `src/pages/admin/AdminRoadmapEditor.test.tsx` | interview questions: add (focus), publish errors, reorder, delete, blank lines dropped |
| End-to-end (Playwright) | `e2e/career.spec.ts` | student: quiz result → goal (pace from quiz) → skill check → plan → dashboard → interview practice |
| End-to-end (Playwright) | `e2e/smoke.spec.ts` | `/paths/:id/plan` (guest and student) and `/paths/:id/interview` |

## Scenarios

- [x] Happy path
- [x] Validation errors
- [x] Each backend error code the UI handles (skill check shows a save error; editor shows career paths)
- [x] Loading and empty states (no goal, goal gone, no questions, all done)
- [x] Light and dark theme (uses the same tokens as F-014)
- [x] Mobile (≤640px) and desktop layouts

## Manual checks

- No Figma frame. Screenshots checked on 2026-12-19: goal card, skill-check dialog, weekly plan, dashboard card, interview practice, Home section.

## Results

| Date | Command | Result |
| ---- | ------- | ------ |
| 2026-12-19 | `npm run typecheck && npm run lint && npm run format:check && npm test` | clean; 66 files, 380 tests passed |
| 2026-12-19 | `npm run test:e2e` | 220 passed, 4 skipped (existing mobile skips). One retry on the existing `/paths` guest smoke test; it then passed 6 of 6 on its own. |
| 2026-12-19 | `npm run build` | ok; `PathPlan` 5.1 kB and `InterviewPractice` 5.1 kB chunks |
| 2026-12-19 | after the review fixes: all checks, `npm test`, `npx playwright test --retries=0` | clean; 383 unit tests; 222 e2e passed, 4 skipped, no retries |

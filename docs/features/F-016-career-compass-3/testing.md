# F-016 — Testing

## Automated

| Level | File | What it covers |
| ----- | ---- | -------------- |
| Unit (Vitest) | `src/lib/careerCompare.test.ts` | `?ids=` parsing (unknown, duplicate, more than three); a row per fact; the pace row only with hours; "—" for missing facts; no salary without its source; salary rows dropped when no roadmap can show one |
| Unit (Vitest) | `src/schemas/roadmap.test.ts` | common questions and projects: drafts may be unfinished, publish needs both halves; a career with only these is kept; limits, unique ids, known level |
| Unit (Vitest) | `src/api/mock/routes/adminPaths.test.ts` | seeded questions and projects filled in for roadmaps stored before F-016, emptied lists stay empty; reserved id `compare`; the lists are stored |
| Component (RTL) | `src/pages/paths/CareerCompare.test.tsx` | compare page: columns from the link, add and remove up to three, fewer than two, draft and unknown ids ignored, pace row; links from the quiz result, `/paths` and the career card; roadmap page: questions open, projects in level order, empty sections hidden |
| Component (RTL) | `src/pages/admin/AdminRoadmapEditor.test.tsx` | common questions and projects: add (focus), publish errors, over-long skill named, level, reorder, delete, blank skill lines dropped |
| End-to-end (Playwright) | `e2e/career.spec.ts` | quiz result → "Compare these" → reload keeps it → remove a career → open a roadmap → common questions and projects; no sideways page scroll |
| End-to-end (Playwright) | `e2e/smoke.spec.ts` | `/paths/compare`, with and without `?ids=` |

## Scenarios

- [x] Happy path
- [x] Validation errors
- [x] Each backend error code the UI handles (editor shows the career field paths; no new codes)
- [x] Loading and empty states (nothing chosen, one chosen, missing facts, empty lists)
- [x] Light and dark theme
- [x] Mobile (≤640px) and desktop layouts

## Manual checks

- No Figma frame. Screenshots checked on 2026-12-20: compare page (light, dark, 390px, nothing chosen), projects and common questions (light, dark, 390px), career card link, `/paths` banner (desktop, 390px), quiz result.

## Results

| Date | Command | Result |
| ---- | ------- | ------ |
| 2026-12-20 | `npm run typecheck && npm run lint && npm run format:check && npm test` | clean; 68 files, 400 tests passed |
| 2026-12-20 | `npx playwright test --retries=0` | 228 passed, 4 skipped (existing mobile skips). Earlier runs the same evening had page-load timeouts on different, unrelated tests each time while the machine was busy; the final runs were clean. |

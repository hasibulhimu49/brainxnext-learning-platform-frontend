# F-014 — Testing

## Automated

| Level | File | What it covers |
| ----- | ---- | -------------- |
| Unit (Vitest) | `src/lib/careerMatch.test.ts` | parsing and formatting `?a=`; ranking and reasons; drafts, trait-less and non-matching roadmaps left out; level fit and order break ties; hours a week and weeks |
| Unit (Vitest) | `src/schemas/roadmap.test.ts` | a blank or missing career is saved as null; ranges (min > max, not a number); traits (more than 3, repeats); salary needs a source to publish, not to save a draft |
| Unit (Vitest) | `src/api/mock/routes/adminPaths.test.ts` | career saved and served; a roadmap titled "Find" gets `find-2`; a stored roadmap without `career` reads as null |
| Component (RTL) | `src/pages/paths/CareerFinder.test.tsx` | intro → 8 questions, Back, focus on each new question, result with reasons, estimate and links; shared `?a=` link; Retake; broken link starts over; no-match state |
| Component (RTL) | `src/pages/paths/Paths.test.tsx` | `/paths` quiz banner; career card rows; salary only with its source (lakh grouping); no card without information |
| Component (RTL) | `src/pages/admin/AdminRoadmapEditor.test.tsx` | career fields prefilled; trait limit; demand and ways of working; salary without a source blocks saving; saved values |
| End-to-end (Playwright) | `e2e/career.spec.ts` | `/paths` → quiz → result (kept after reload) → best roadmap → career card |
| End-to-end (Playwright) | `e2e/smoke.spec.ts` | `/paths/find` and a result link render without errors |

## Scenarios

- [x] Happy path
- [x] Validation errors
- [x] Each backend error code the UI handles (the existing `VALIDATION_ERROR` path of the editor, now with career paths)
- [x] Loading and empty states (`QueryStatus`; no-match result; roadmap without career info)
- [x] Light and dark theme
- [x] Mobile (≤640px) and desktop layouts

## Manual checks

- No Figma frame exists for this feature. Screenshots were checked on 2026-12-19: `/paths` banner, a question, the result (desktop and 390px), the career card (light and dark) and the admin Career card.

## Results

| Date | Command | Result |
| ---- | ------- | ------ |
| 2026-12-19 | `npm run typecheck && npm run lint && npm test` | clean; 63 files, 356 tests passed |
| 2026-12-19 | `npm run test:e2e` | 214 passed, 4 skipped (as before: mobile skips of the editor drag tests) |
| 2026-12-19 | `npm run build` | ok; `CareerFinder` chunk 9.7 kB (3.5 kB gzip) |

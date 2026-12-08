# F-012 — Testing

## Automated

| Level | File | What it covers |
| ----- | ---- | -------------- |
| Unit (Vitest) | `src/lib/roadmap.test.ts` | Node states (guest, marked, course or lesson finished, started), soft lock, loop detection, learning order, stages; sub-topics share their topic's lock, a ticked one puts the topic in progress, the last one (or its finished lesson) completes it, `findItem` |
| Unit (Vitest) | `src/schemas/roadmap.test.ts` | Draft vs publish rules, loops, self, duplicate and dangling links, lesson needs course; sub-topics default to `[]`, need titles to publish, unique ids, lesson needs course, YouTube / Vimeo only, at most 12 |
| Mock API (Vitest) | `src/api/mock/routes/paths.test.ts` | Seeds are valid graphs (topic and sub-topic links point at real courses and lessons), drafts hidden, progress marking, refusal while prerequisites are missing, a topic with sub-topics can't be marked ("Tick its sub-topics instead."), sub-topic marking, finished lessons count |
| Mock API (Vitest) | `src/api/mock/routes/adminPaths.test.ts` | Admin only, list counts (topics, sub-topics, links), create draft → publish, unique ids, publish blocked for an untitled draft, refusals (loop, unknown course or lesson, bad sub-topic video, sub-topic lesson not in its course, link to a sub-topic), edit and delete with progress |
| Component (RTL) | `src/pages/paths/Paths.test.tsx` | List view, badges, drawer checklist: ticking both sub-topics completes the topic and unlocks its child, Mark complete disabled when locked, locked sub-topics can't be ticked, video embed, lesson link, guest login link and read-only checklist |
| Component (RTL) | `src/pages/admin/AdminRoadmapEditor.test.tsx` | New roadmap: add sub-topics, publish errors on the sub-topic fields (title, video link), reorder by keyboard, delete, publish and saved order; edit mode: prerequisites, sub-topic list, delete and Undo |
| End-to-end (Playwright) | `e2e/roadmap.spec.ts` | Zoom and fit, ticking sub-topics completes a topic and survives reload, keyboard Enter, list view, topics-only canvas with badges, drawer video, locked checklist; admin editor: drag, link, loop refusal, add sub-topics, drag to reorder, publish, learner order, unpublish |
| End-to-end (Playwright) | `e2e/smoke.spec.ts` | `/paths/backend-developer?node=…`, `/admin/roadmaps`, `/admin/roadmaps/new`, `/admin/roadmaps/backend-developer/edit` render without console errors |

## Scenarios

- [x] Happy path (learner and admin)
- [x] Validation errors (client schema and mock API return the same field paths)
- [x] Backend errors the UI handles: 401 (log in link), 404 (draft or unknown roadmap), 422 (prerequisites missing, invalid graph)
- [x] Loading and empty states (empty editor canvas, no roadmaps)
- [x] Light and dark theme (checked in the browser)
- [x] Mobile (list view by default, bottom-sheet drawer) and desktop layouts. The editor's drag and drop is tested on desktop only.

## Manual checks

- No Figma frame exists for the graph. It uses the existing tokens, cards and pills.
- Checked in the browser (sub-topics v1): learner tree with sub-topics, drawer, admin list, editor drag, link refusal toast, add sub-topic, connector side switch. v2 (checklists) is covered by the e2e spec above.

## Results

| Date | Command | Result |
| ---- | ------- | ------ |
| 2026-12-07 | `npm run typecheck && npm run lint && npm run format:check && npm test` | Clean; 58 files, 311 tests passed |
| 2026-12-07 | `npm run test:e2e` | 206 passed, 2 skipped (keyboard and editor flows skip the phone project by design) |

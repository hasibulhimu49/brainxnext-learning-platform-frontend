# F-012 — Implementation plan

**Status:** Approved 2026-12-07 and done. Section 11 (sub-topics) approved the same day, with both recommended decisions.

## 1. Requirement

Turn the roadmap detail page into an interactive skill tree with node states and a node drawer, and add an admin editor for roadmaps with Draft / Published (see [feature.md](feature.md)). This replaces the ordered `steps` list of F-008 with a graph of nodes and prerequisite edges.

## 2. Existing architecture and patterns to reuse

- F-008 roadmaps: `types/path.ts`, `db/paths.ts` (a fixed list today), `routes/paths.ts`, `pathService`, `queries/paths.ts`, `hooks/usePathSteps.ts`, pages `Paths.tsx` and `PathDetail.tsx`. Public URLs stay `/paths` and `/paths/:pathId`; the UI keeps calling them "Career roadmaps".
- Course and enrolment data from `useCourses` / `useEnrollments`; lesson completion from the existing progress data.
- Admin: `AdminSidebar`, the `:section` pattern in `AdminDashboard` (list sections live in `pages/admin/sections`), `DataTable`, `RowActions`, `TypeToConfirmDialog`, `Pill`.
- Standalone editor page, Save draft / Publish buttons, unsaved-changes guard and React Hook Form + Zod: copied from the course editor (`AdminNewCourse`).
- The shadcn `dialog` primitive, restyled as a side drawer (bottom sheet on phones).
- `createCollection` for mock storage.

## 3. Backend API dependencies

No backend documentation exists. As with F-011, these are provisional mock endpoints, a stated exception that needs your approval.

| Endpoint | Request | Response type (`src/types`) | Error codes handled |
| -------- | ------- | --------------------------- | ------------------- |
| `GET /paths` (changed) | — | `LearningPath[]`, published only, now with `nodes` and `edges` | — |
| `GET /paths/:id` (changed) | — | `LearningPath`; a draft → `404` | `NOT_FOUND` |
| `GET /me/paths/:id/progress` (new) | — | `RoadmapProgress` `{ pathId, completed: string[] }` | `401` |
| `PUT /me/paths/:id/progress` (new) | `{ nodeId, completed: boolean }` | `RoadmapProgress` | `401`, `NOT_FOUND`, `VALIDATION_ERROR` (locked node) |
| `GET /admin/paths` (new) | — | `AdminList<AdminPathRow>` (title, nodes, status, updated) | admin guard |
| `POST /admin/paths` (new) | `{ path, status }` | `{ id, status }` | `VALIDATION_ERROR` (incl. loops) |
| `GET` · `PATCH` · `DELETE /admin/paths/:id` (new) | `{ path?, status? }` | `AdminPathDetail` · `{ id, deleted }` | `NOT_FOUND`, `VALIDATION_ERROR` |

Shapes:

- `LearningPath` keeps `id, title, tagline, description, icon, grad, level, outcomes` and gains `status: "draft" | "published"`, `nodes: RoadmapNode[]`, `edges: RoadmapEdge[]`, `updatedAt`. `steps` is removed.
- `RoadmapNode` = `{ id, title, summary, courseId: string | null, lessonId: string | null, x, y }`.
- `RoadmapEdge` = `{ id, from, to }`, where `from` is the prerequisite.

## 4. Affected frontend features

- `/paths/:pathId` is rebuilt as the tree view, with a list view and the node drawer. The header, outcomes, Continue and Add-to-cart parts are kept.
- `/paths` cards: the "N courses" count comes from course-linked nodes.
- Admin: new sidebar entry "Roadmaps", list section, and the editor pages.
- Mock: the four seeded roadmaps become graphs (their courses plus a few topic nodes and branches, so the demo shows branching), stored in a collection so admin edits persist.

## 5. State ownership

| State | Owner (TanStack Query / Zustand store / local) | Why |
| ----- | ---------------------------------------------- | --- |
| Roadmaps, admin roadmaps | TanStack Query (`keys.paths`, `keys.admin`) | Server state |
| Learner node progress | TanStack Query (`keys.me.pathProgress(id)`), optimistic update on Mark complete | Server state, under `me` so it clears on sign-out |
| Node states | Derived on each render (`lib/roadmap.ts`) from roadmap, progress, enrolments | Computed, never stored |
| Zoom, pan, open node, tree / list | Local component state | Page-only UI |
| Editor: roadmap details | React Hook Form | Form fields |
| Editor: nodes, edges, selection, undo stack | Local state in the editor page | Unsaved draft; saved through the mutation |

Nothing is added to Zustand.

## 6. Routing

- Unchanged: `/paths`, `/paths/:pathId` (public).
- `/admin/roadmaps` through the existing `admin/:section` route.
- New, standalone like the course editor and guarded by `RequireRole admin`: `/admin/roadmaps/new` and `/admin/roadmaps/:pathId/edit`.
- `?node=<id>` on `/paths/:pathId` opens that node's drawer, so a node can be linked and Back closes the drawer.

## 7. Validation

- `src/schemas/roadmap.ts`:
  - **Draft schema:** shapes only; node and edge ids are unique, and edges point at existing nodes.
  - **Publish schema:** adds title, tagline, at least one node, every node titled, `lessonId` only with a `courseId`, and no loops. Messages are shown next to the field, or on the node in the canvas.
- A shared `findCycle(nodes, edges)` in `lib/roadmap.ts`. The editor uses it to refuse a connection on the spot ("That link would make a loop"), and the mock uses it to reject saves.
- The mock checks that `courseId` and `lessonId` exist.

## 8. Files

| File | Change |
| ---- | ------ |
| `package.json` | add `@xyflow/react` (graph canvas: zoom, pan, drag, connect, minimap, keyboard) |
| `src/types/path.ts`, `src/types/admin.ts` | graph types, progress, admin rows |
| `src/schemas/roadmap.ts` (+ test) | draft and publish rules |
| `src/lib/roadmap.ts` (+ test) | node states, loop check, prerequisite order, list-view order |
| `src/api/mock/db/paths.ts` | seeded graphs, collection, progress storage |
| `src/api/mock/routes/paths.ts`, `routes/admin.ts` (+ tests) | endpoints above |
| `src/services/pathService.ts`, `adminService.ts`; `src/queries/paths.ts`, `admin.ts`, `keys.ts` | new calls and hooks |
| `src/hooks/usePathSteps.ts` | course steps from nodes (Continue, cart) |
| `src/components/roadmap/RoadmapNode.tsx` | one node: title, state colour and icon, linked-course chip |
| `src/components/roadmap/RoadmapCanvas.tsx` | read-only canvas: zoom buttons, fit view, minimap, legend, keyboard |
| `src/components/roadmap/RoadmapList.tsx` | list view grouped by prerequisite depth |
| `src/components/roadmap/NodeDrawer.tsx` | details, prerequisites, course / lesson card, Mark complete |
| `src/pages/paths/PathDetail.tsx`, `Paths.tsx` (+ tests) | new view and counts |
| `src/pages/admin/sections/RoadmapsSection.tsx` | admin list |
| `src/pages/admin/AdminRoadmapEditor.tsx` | editor page |
| `src/components/admin/roadmap-editor/*` | editable canvas, node panel (title, summary, course, lesson), toolbar |
| `src/components/admin/AdminSidebar.tsx`, `src/routes/AppRoutes.tsx`, `index.html` | entry, routes, icons |
| `e2e/roadmap.spec.ts`, `e2e/smoke.spec.ts`, `docs/*` | tests and docs |

## 9. Testing

- **Unit:**
  - Node states for every case (marked, course done, lesson done, started, locked by one of two parents, guest).
  - Loop detection, schemas, order.
  - Mock: drafts hidden, progress saved, locked node refused, admin create / edit / publish / delete, loops rejected.
- **Component:**
  - Drawer opens from a node and from `?node=`.
  - Mark complete, then the child unlocks.
  - Guest prompt; list view.
  - Admin panel: edit node fields, link a course and lesson, delete a node (removes its edges), publish errors.
  - The canvas library needs `ResizeObserver` in jsdom, so a small stub goes in test setup.
- **End-to-end:**
  - Learner: zoom in and out, fit, open a node, mark complete, a locked child becomes available, reload keeps it.
  - Admin: new roadmap, add two nodes, drag one, connect them by dragging between handles, try a loop (refused), publish, see it on `/paths`, unpublish, gone.
  - Smoke test for the new routes.
- `npm run typecheck && npm run lint && npm test && npm run test:e2e`.

## 10. Risks and open questions

- **New dependency.** `@xyflow/react` (React Flow, MIT) is about 50 kB gzipped, loaded only on the roadmap page and the editor. Hand-building zoom, pan, dragging, connecting and keyboard access would be a lot of fragile code. It depends on Zustand, which the project already uses.
- **Data shape change.** `steps` is replaced by `nodes` and `edges`. Roadmaps are stored in the browser from now on, so admin edits persist like courses do.
- **Phones.** The tree works with pinch and drag, but the default view under 640 px is the list. A toggle switches between them on any screen size.
- **Accessibility.** Nodes are focusable buttons (Tab, Enter opens the drawer), and the list view is the fully accessible alternative. In the editor, connecting needs a mouse or touch. As a keyboard alternative, the node panel has a "Prerequisites" picker that adds and removes links.
- **Size.** This is the largest feature so far. I would build it in two phases, each fully tested: (1) learner tree, drawer and progress; (2) the admin editor.
- **No Figma design.** Node and drawer styling follows the existing cards and pills.

## 11. Addendum: Sub-topics on the canvas (approved 2026-12-07, replaced by section 12)

Request (2026-12-07): keep the current roadmap UI, progress tracking and admin controls as they are, and add sub-topic nodes.

### Data model (provisional, mock only)

- `RoadmapNode` gains `kind: "topic" | "subtopic"` and `parentId: string | null`. Existing nodes become `kind: "topic", parentId: null` (the mock migrates stored data on read, so nothing breaks).
- A sub-topic belongs to exactly one main topic (`parentId`). It is not part of the prerequisite graph: no edges start or end at a sub-topic. The parent link replaces the edge.
- Validation (draft and publish, client and mock): `parentId` must point at a main topic, main topics have no `parentId`, no edge touches a sub-topic. Publish also needs every sub-topic titled.
- Seeds: 2–3 sub-topics under a few Backend Developer topics, so the demo shows the feature.

### Learner tree (same UI, plus sub-topics)

- Sub-topic cards are smaller (180 × 56 instead of 220 × 76) with a "SUB-TOPIC" label. They use the same four states and colours.
- Connectors run from the parent's left or right side, whichever side the sub-topic is on. They are thin (1.5px) dashed lines with no arrowhead, so they read differently from prerequisite arrows.
- A sub-topic's state:
  - Locked while its parent is locked (it shares the parent's prerequisites).
  - Otherwise Completed when marked, or when its linked course or lesson is finished. In progress / Available follow the same rules as topics.
- Clicking a sub-topic opens the same drawer with Mark complete; the soft lock applies. The drawer shows "Part of: <parent>" instead of the Prerequisites and Unlocks lists.
- The list view shows sub-topics indented under their parent.
- Keyboard: Tab order is parent, then its sub-topics.

### Admin editor (same controls, plus sub-topics)

- The topic panel gets a Type switch, "Main topic" or "Sub-topic". For a sub-topic, a "Parent topic" select lists only main topics, and the Prerequisites picker is hidden.
- A main topic's panel gets "+ Add sub-topic". It places the new card beside the parent (right side, stacked down) and selects it.
- Sub-topics drag freely like topics. The connector follows to the nearer side.
- On the canvas, dragging from a main topic's side dot to a card makes that card its sub-topic. Top and bottom dots stay prerequisite links.
- Turning a main topic into a sub-topic removes its prerequisite links (undoable, with a toast). This is refused while it has sub-topics of its own.
- Deleting a main topic also deletes its sub-topics (undoable). The confirmation toast says how many.

### Decisions (approved as recommended)

1. **Does a main topic need its sub-topics?** **No**, sub-topics are optional extras, as on roadmap.sh. The alternative is that a main topic only counts as done once all its sub-topics are done.
2. **Progress count ("5/8 topics"):** main topics only, with sub-topics shown separately in the progress card ("3/7 sub-topics").

### Files

- `src/types/path.ts`, `src/schemas/roadmap.ts`, `src/lib/roadmap.ts` (states, ordering, stages ignore sub-topics; new `subtopicsOf`), `src/api/mock/db/paths.ts` (seed + migration), `src/api/mock/routes/paths.ts` (mark rules).
- `src/components/roadmap/*`: canvas (side handles, edge style), node card (`size`), list (indent), drawer ("Part of").
- `src/components/admin/roadmap-editor/*`: graph hook (`addSubtopic`, kind / parent changes), canvas (side handles), node panel (Type and Parent).
- Tests: lib (states and ordering with sub-topics), schemas, mock routes, Paths page (sub-topic drawer and mark complete), editor panel, plus e2e for both the learner and the admin flow.

## 12. Addendum: Sub-topics as a drawer checklist (approved 2026-12-07)

Replaces the canvas layout of section 11. Request: keep the canvas clean (main topics only), show a sub-topic progress badge on each main topic, list the sub-topics as an interactive checklist in the drawer, and edit them as an ordered list in the admin topic panel.

### Decisions (approved as recommended)

1. **Progress (option 1):** a main topic that has sub-topics completes automatically when all of them are done. It has no manual "Mark complete"; the checklist drives it. Its own linked course finishing still completes it too. Overall progress counts main topics ("5/8 topics").
2. **Links:** a sub-topic can link a course (or one lesson of it) and / or a YouTube or Vimeo video URL. The video plays inside the drawer.

### Data model (provisional, mock only)

- `RoadmapNode` drops `kind` / `parentId` and gains `subtopics: RoadmapSubtopic[]` (ordered). `RoadmapSubtopic { id, title, summary, courseId, lessonId, videoUrl }`. Sub-topics have no canvas position.
- Learner progress keeps one `completed` list. Sub-topic ids are unique within a roadmap, so they share it with main topics.
- Mock migration on read:
  - Section 11 sub-topic nodes (`kind: "subtopic"`) fold into their parent's list, in their old top-to-bottom order.
  - Nodes without the field get `subtopics: []`.

### Rules

- **Sub-topic state:**
  - Completed: marked, or its linked course or lesson is finished.
  - In progress: its course or lesson has been started.
  - Locked: its main topic's prerequisites aren't done (soft lock: it can still be opened).
  - Available: none of the above.
- **Main topic with sub-topics:**
  - Completed when all its sub-topics are done, or when its own linked course or lesson is finished.
  - In progress once any sub-topic is done or started.
  - Otherwise the existing rules apply.
- **`PUT /me/paths/:id/progress`:**
  - Accepts a main topic or sub-topic id.
  - A sub-topic needs its main topic's prerequisites done.
  - Marking a main topic that has sub-topics directly is refused: `422` "Tick its sub-topics instead."
- **Validation:**
  - Ids are unique across topics and sub-topics, and a lesson needs its course.
  - The video URL must be an https YouTube or Vimeo link (same check as the course editor).
  - Up to 12 sub-topics per topic. Publishing needs every sub-topic titled. The mock checks that linked courses and lessons exist.

### UI

- **Canvas and list view:** main topics only. A topic with sub-topics shows a pill with "2/5" and a mini bar ("5 sub-topics" in the editor). Section 11's sub-topic cards, dashed connectors and side dots are removed.
- **Drawer:**
  - The main topic's details and links, then a "Sub-topics" checklist.
  - Each row has a tick button and a title that expands in place to show the summary, the embedded video and the course or lesson link.
  - Ticks are disabled while the topic is locked ("Finish X first"). Guests get the existing log-in link.
  - A topic with sub-topics shows "Completes when all N sub-topics are done" instead of Mark complete.
- **Admin topic panel:**
  - A "Sub-topics" section, with an add button.
  - Each item shows its title, description, course and lesson, video URL and a delete button.
  - Items reorder by drag, or with the keyboard through the F-010 `SortableList`.
  - Changes go into the editor's Undo history.
  - The Type switch, Parent dropdown and side-dot drag are removed.

### Tests

Update the lib, schema, mock route, Paths page, editor and e2e tests for the new shape: badge, checklist ticks updating the badge and topic count, auto-completion, the refused direct mark, and admin add / reorder / delete.

# F-010 — Implementation plan

**Status:** Approved (by the project owner, 2026-12-07) — implemented

> Do not start coding until this plan is approved.

## 1. Requirement

Add a video link to each class in the course editor and let admins reorder modules and classes by dragging (see [feature.md](feature.md)). Both travel in the existing course payload.

## 2. Existing architecture and patterns to reuse

- `CourseEditor` in `src/pages/admin/AdminNewCourse.tsx`: React Hook Form with `useFieldArray` for `modules`; `ModuleEditor` holds the nested `lessons` field array. `useFieldArray` already provides `move(from, to)`.
- `src/schemas/course.ts`: `courseDraftSchema` / `coursePublishSchema`, shared by the form and the mock routes.
- `useSaveCourse` / `useUpdateCourse` (`src/queries/admin.ts`) and `adminService` send `CourseDraftValues` unchanged, so they need no edits.
- `FieldError` from `components/common/FormFeedback` for the inline message.

## 3. Backend API dependencies

No backend documentation exists for admin courses. Nothing new is added to the mock; the existing provisional endpoints carry the changed payload.

| Endpoint | Request | Response type (`src/types`) | Error codes handled |
| -------- | ------- | --------------------------- | ------------------- |
| `POST /admin/courses` (mock, provisional) | `{ course, status }` — lessons gain `video` | `{ id, status }` | validation error shown in the existing `Alert` |
| `PATCH /admin/courses/:id` (mock, provisional) | `{ course }` — same | `AdminCourseDetail` | same |

## 4. Affected frontend features

- Course editor (new and edit mode): a video link row under each class; drag handles on modules and classes.
- Admin course detail: a small icon on classes that have a video.
- Mock database: seeded and previously stored courses get `video: ""`.

## 5. State ownership

| State | Owner (TanStack Query / Zustand store / local) | Why |
| ----- | ---------------------------------------------- | --- |
| Video link, module order, class order | React Hook Form state in `CourseEditor` | Part of the unsaved form, like every other field |
| Saved course | TanStack Query (`keys.detail("courses", id)`) | Server state; the existing mutations already invalidate it |
| Drag in progress | Inside the drag library | Transient UI state |

## 6. Routing

No changes.

## 7. Validation

- `lessonSchema` gains `video: z.string()` with a refinement: empty, or an `https` URL whose host is `youtube.com`, `www.youtube.com`, `m.youtube.com`, `youtu.be`, `vimeo.com` or `player.vimeo.com`. Message: "Use a YouTube or Vimeo link".
- The rule sits in the draft schema, so it applies to drafts and published courses, in the form and in the mock.
- The field is validated on blur, and all video fields are checked before any save; a save with a bad link is stopped and the field shows the message.
- `emptyLesson()` returns `video: ""`.

## 8. Files

| File | Change |
| ---- | ------ |
| `package.json` | add `@dnd-kit/core`, `@dnd-kit/sortable`, `@dnd-kit/utilities` |
| `src/schemas/course.ts` | `video` on lessons, URL rule, `emptyLesson` |
| `src/schemas/course.test.ts` | cases for the URL rule |
| `src/components/admin/course-editor/ModuleEditor.tsx` | drag handle on the module header; sortable class rows; video link input and error per class |
| `src/components/admin/course-editor/Sortable.tsx` | new: `SortableList` and `SortableRow`, used by modules and classes |
| `src/pages/admin/AdminNewCourse.tsx` | sortable context around the module list, `modules.move` on drop, video check before save |
| `src/pages/admin/AdminCourseDetail.tsx` | video indicator on classes |
| `src/api/mock/db/admin.ts` | seed `video: ""`; fill in `video` for courses stored before this change |
| `src/pages/admin/AdminNewCourse.test.tsx` | new cases (below) |
| `index.html` | add `drag_indicator` to `icon_names` |
| `docs/features/F-010-course-video-reorder/*` | testing, review, changelog |

## 9. Testing

- Schema: empty link passes; YouTube and Vimeo links pass; `http`, other hosts and plain text fail.
- Component: typing a bad link shows the message and blocks Save; a good link is sent in the payload and is loaded again in edit mode.
- Component: reordering a module and a class with the keyboard (Space, arrow, Space on the handle) changes the saved order.
- A course stored without `video` opens in edit mode and saves.
- `npm run typecheck && npm run lint && npm test`; the e2e smoke test because the admin editor route changes.

## 10. Changes made during implementation

- **Keyboard reordering uses the arrow keys directly** (focus a handle, press up or down) instead of the drag library's pick-up / drop keyboard mode. That mode chooses the drop target by geometry and picked the wrong one when modules had very different heights.
- **Mouse and touch drops use the row under the pointer** for the same reason.
- The first class of the seeded "Generics in Java" course has a demo video link.

## 11. Risks and open questions

- **New dependency.** `@dnd-kit` (about 15 kB gzipped across the three packages, React 19 compatible) gives mouse, touch and keyboard dragging with screen-reader announcements. Native HTML drag events do not work on touch screens or from the keyboard. The no-dependency alternative is up/down buttons on each row.
- **"Persisted on drop".** The editor saves only when the admin presses a save button. A drop updates the form (and marks it unsaved); the order reaches the API on save. Saving on every drop would be a change to how this page works and is impossible for a course that has not been created yet.
- **"Saved to the database schema".** This repository has no backend or database. The field is stored by the mock (browser storage). The real schema change is backend work, and the field name `video` is provisional until the backend docs exist.
- **File upload is not included.** There is no upload endpoint or storage, and CLAUDE.md forbids inventing one. The existing thumbnail picker has the same limit: it previews the file but never sends it.
- **Video is per class, not one per course.** Classes are the video units in the editor and the player. Say so if a single course-level promo video was meant.
- **Not in the Figma exports.** The handle and the link row are styled to match the existing editor rows.

# F-012 — Review

**Reviewer:** Claude (self-review; needs a human review)
**Date:** 2026-12-07

## Checklist

- [x] Matches `feature.md` and the approved `implementation-plan.md` (including the sub-topics addenda, sections 11 and 12)
- [ ] Uses only documented backend endpoints and fields. The roadmap endpoints are provisional mock endpoints, approved as an exception, because there are no backend docs yet.
- [x] API calls go through `src/services` + TanStack Query (no axios/fetch in components)
- [x] Response types are explicit; `success` is checked via the envelope; errors use `ApiError` / `errorMessage`
- [x] Server state is not copied into Zustand. The editor's unsaved graph is page-local React Flow state.
- [x] Forms use React Hook Form + Zod (roadmap details). Topic fields are validated with the same Zod schema on save.
- [x] No `any`; typecheck, lint and Prettier clean
- [x] Tests from `testing.md` added and passing
- [ ] Matches the Figma design. There is no Figma frame for this; it follows the existing tokens.
- [x] New dependency `@xyflow/react` (approved in the plan): zoom, pan, drag and connect would otherwise be a large custom build.

## Findings

| # | Severity | Finding | Resolution |
| - | -------- | ------- | ---------- |
| 1 | Low | Undo covers changes to the tree's shape (add, delete, move, link, course, sub-topic add / reorder / delete) but not typing in a field | Accepted; text fields have the browser's own undo |
| 2 | Info | Sub-topic ids share the progress `completed` list with topic ids | Ids are unique within a roadmap (schema check); fine until the backend says otherwise |
| 3 | Low | A topic with sub-topics has no manual Mark complete | As decided (option 1): its checklist completes it |
| 4 | Info | Node and progress shapes are provisional until the backend docs arrive | Update `src/types/path.ts`, the schemas and the mock when they do |
| 5 | Fixed (2026-12-08) | Closing the drawer left an extra history entry (Back looked dead) | Opening pushes once; closing goes back |
| 6 | Fixed (2026-12-08) | Courses linked only from sub-topics were missing from the course list, hours and "add to cart" | Included after their topic's course |
| 7 | Fixed (2026-12-08) | A failed tick before progress loaded wasn't rolled back; quick ticks could race | Rollback removes the guess; every save refetches |
| 8 | Fixed (2026-12-08) | "Mark complete" could be double-clicked mid-save | Disabled while saving |

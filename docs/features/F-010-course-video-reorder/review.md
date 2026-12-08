# F-010 — Review

**Reviewer:** self-review (Claude) — needs a human review before merge
**Date:** 2026-12-07

## Checklist

- [x] Matches `feature.md` and the approved `implementation-plan.md`
- [ ] Uses only documented backend endpoints and fields — no backend docs exist; `video` is a provisional field on the existing mock endpoints
- [x] API calls go through `src/services` + TanStack Query (no axios/fetch in components)
- [x] Response types are explicit; `success` is checked via the envelope; errors use `ApiError` / `errorMessage`
- [x] Server state is not copied into Zustand; any new global state has a documented owner
- [x] Forms use React Hook Form + Zod
- [x] No `any`; typecheck, lint and Prettier clean
- [x] Tests from `testing.md` added and passing
- [ ] Matches the Figma design in light and dark mode, desktop and mobile — no Figma frame; light theme checked on desktop and mobile, dark theme not checked
- [x] No new dependency without justification — `@dnd-kit/core`, `@dnd-kit/sortable`, `@dnd-kit/utilities` (approved in the plan)

## Findings

| # | Severity | Finding | Resolution |
| - | -------- | ------- | ---------- |
| 1 | Medium | Keyboard pick-up / drop from the drag library chose the wrong target for modules of different heights | Replaced by direct arrow-key moves |
| 2 | Medium | Dragging a tall module over a short one did not reorder | Drop target is now the row under the pointer |
| 3 | Low | A click within 50 ms of a drop is ignored by the drag library | Left as is; too short for a person to hit |

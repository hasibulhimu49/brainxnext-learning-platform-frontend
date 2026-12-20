# Feature documentation

One folder per feature, named `F-<number>-<short-name>` (three-digit number, kebab-case name):

```
docs/features/F-011-voucher-coupon/
├── feature.md               what and why: user stories, screens, rules, API dependencies
├── implementation-plan.md   how: files, state, routes, validation — approved before coding
├── testing.md               what is tested and how (unit, component, e2e, manual)
├── review.md                review checklist and findings before merge
└── changelog.md             short log of what shipped and when
```

## Workflow

1. Copy `_template/` to a new folder and fill in `feature.md`.
2. Write `implementation-plan.md` (follow "Before Coding" in `CLAUDE.md`), then **stop for approval**.
3. Implement. Keep `testing.md` in sync with the tests you write.
4. Fill in `review.md` before merging.
5. Add a line to `changelog.md` when it ships.

## Rules

- Backend API documentation is the source of truth. `feature.md` links to the endpoints it depends on; it does not invent or redefine them. Unknowns go under "Open questions".
- Keep docs short and current — update them in the same change as the code.
- Use the next free number. Numbers are never reused.

## Index

| ID  | Feature | Status |
| --- | ------- | ------ |
| [F-001](F-001-bdt-currency/feature.md) | Prices in Bangladeshi Taka (৳) | Done — 2026-11-25 |
| [F-002](F-002-final-polish/feature.md) | Final polish: missing screens and broken flows | Done (phases 1–4) — 2026-11-25 |
| [F-003](F-003-mobile-responsive/feature.md) | Mobile responsiveness pass | Done — 2026-11-25 |
| [F-004](F-004-wishlist-cart/feature.md) | Wishlist and cart | Done — 2026-11-26 |
| [F-005](F-005-next-ai-chat/feature.md) | Next AI chat (demo answers) | Done — 2026-11-26 |
| [F-006](F-006-course-reviews/feature.md) | Course reviews | Done — 2026-11-26 |
| [F-007](F-007-module-quizzes/feature.md) | Module quizzes | Done — 2026-11-26 |
| [F-008](F-008-learning-paths/feature.md) | Learning paths (shown as "Career roadmaps") | Done — 2026-11-26 |
| [F-009](F-009-final-audit/feature.md) | Final audit: structure, bugs, copy, accessibility, performance, docs | Done — 2026-11-27 |
| [F-010](F-010-course-video-reorder/feature.md) | Course editor: class video link and drag-to-reorder curriculum | Done — 2026-12-07 |
| [F-011](F-011-student-id-card/feature.md) | Student ID card: profile photo, card with PNG / print, public verification | Done — 2026-12-07 |
| [F-012](F-012-roadmap-skill-tree/feature.md) | Roadmap skill tree (zoom/pan, node states, drawer, sub-topics) and admin roadmap editor | Done — 2026-12-07 |
| [F-013](F-013-video-upload/feature.md) | Admin "Upload video" button: direct upload to Mux, reference saved in the video field | Done — 2026-12-08 |
| [F-014](F-014-career-compass/feature.md) | Career Compass: roadmap-finder quiz, career info on roadmaps, admin career fields | Done (phase 1) — 2026-12-19 |
| [F-015](F-015-career-compass-2/feature.md) | Career Compass 2–3: skill check, goal and weekly plan, interview practice, Next AI career replies, Home and dashboard entry points | Done — 2026-12-19 |
| [F-016](F-016-career-compass-3/feature.md) | Career Compass 3: compare careers, common questions and projects to build on roadmaps | Done — 2026-12-20 |
| [F-017](F-017-notes-naming/feature.md) | "Notes" instead of "Handbook" in all visible text | Done — 2026-12-20 |

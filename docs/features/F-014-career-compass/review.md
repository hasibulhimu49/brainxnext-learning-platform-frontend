# F-014 — Review

**Reviewer:** Claude (self-review; a human review is still needed)
**Date:** 2026-12-19

## Checklist

- [x] Matches `feature.md` and the approved `implementation-plan.md` (deviations listed in its section 11)
- [ ] Uses only documented backend endpoints and fields. **No:** `career` is a provisional mock field. This exception was approved, as in F-012.
- [x] API calls go through `src/services` + TanStack Query (no axios/fetch in components). No new calls.
- [x] Response types are explicit; `success` is checked via the envelope; errors use `ApiError` / `errorMessage`
- [x] Server state is not copied into Zustand. Quiz answers live in the URL.
- [x] Forms use React Hook Form + Zod
- [x] No `any`; typecheck, lint and Prettier clean
- [x] Tests from `testing.md` added and passing
- [ ] Matches the Figma design in light and dark mode, desktop and mobile. **No Figma frame exists;** it follows the existing `/paths` styles.
- [x] No new dependency

## Findings

| # | Severity | Finding | Resolution |
| - | -------- | ------- | ---------- |
| 1 | Medium | The Career card above the skill tree pushed the canvas below the fold and broke `e2e/roadmap.spec.ts` | Moved the card below the skill tree |
| 2 | Low | The demand and months-to-job-ready values in the seeds are editorial estimates | Listed under open questions in `feature.md`; can be edited in the admin |
| 3 | Low | Quiz questions are in the frontend, so changing one needs a deploy | Accepted for the MVP (plan, risk 3) |

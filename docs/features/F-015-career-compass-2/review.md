# F-015 — Review

**Reviewer:** Claude (self-review, plus an independent agent review on 2026-12-19; a human review is still needed)
**Date:** 2026-12-19

## Checklist

- [x] Matches `feature.md` and the approved `implementation-plan.md` (deviations listed in its section 11)
- [ ] Uses only documented backend endpoints and fields. **No:** `career.interview` is a provisional mock field. No new endpoints.
- [x] API calls go through `src/services` + TanStack Query
- [x] Response types are explicit; errors use `ApiError` / `errorMessage`
- [x] Server state is not copied into Zustand. `careerStore` holds only ids and numbers, and its owner is documented in CLAUDE.md.
- [x] Forms use React Hook Form + Zod
- [x] No `any`; typecheck, lint and Prettier clean
- [x] Tests from `testing.md` added and passing
- [ ] Matches the Figma design. **No Figma frame exists;** it follows the existing styles.
- [x] No new dependency

## Findings

| # | Severity | Finding | Resolution |
| - | -------- | ------- | ---------- |
| 1 | Medium | The goal and plan live in the browser, so they don't follow the learner to another device | Approved trade-off; move to the account when the backend has an endpoint |
| 2 | Low | The skill check saves one item at a time (one request each) | Fine for up to 80 topics; a bulk endpoint would be better on the real backend |
| 3 | Low | Topics without a whole course use a 2-hour estimate | Labelled "≈" and explained in the UI |
| 4 | Low | The demo assistant's distress detection is keyword-based | Says it is not a counsellor; the real AI backend should handle this properly |
| 5 | High | Next AI: a greeting ("hi, …") was checked before distress, so "hi, I want to kill myself" got the cheerful greeting | Distress checks now run first; tested |
| 6 | Medium | Next AI: the career keywords (`confused`, `job`, "what should I learn") took over lesson help and course answers | Career check moved after the lesson branch, with narrower phrases; tested |
| 7 | Medium | Opening a finished quiz link (shared, or "See my quiz results") overwrote the saved pace and answers | Saved only when the last question is answered; tested (unit and e2e) |
| 8 | Medium | A key point over 160 characters blocked saving with no message | The first per-point error is shown under the field; tested |
| 9 | Medium | Browsers that had stored mock roadmaps never got the new career info, interview questions or sample salaries | Missing fields are filled from the seed by id, and the mock key moved to `bxn-mock-paths-v2` (demo edits start over); tested |
| 10 | Low | The skill-check dialog could be closed while saving, which hid a failed save | Close, Escape and outside click are blocked while saving |
| 11 | Low | A topic that was both marked and finished by its course could be "unticked", which did nothing | "Finished" now ignores marks; tested |

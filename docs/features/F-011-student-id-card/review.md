# F-011 — Review

**Reviewer:** self-review (Claude) — needs a human review before merge
**Date:** 2026-12-07

## Checklist

- [x] Matches `feature.md` and the approved `implementation-plan.md`
- [ ] Uses only documented backend endpoints and fields — no backend docs exist; three provisional mock endpoints, approved by the project owner
- [x] API calls go through `src/services` + TanStack Query (no axios/fetch in components)
- [x] Response types are explicit; `success` is checked via the envelope; errors use `ApiError` / `errorMessage`
- [x] Server state is not copied into Zustand; any new global state has a documented owner
- [x] Forms use React Hook Form + Zod — the photo picker is a single file input checked with a Zod schema, not a form
- [x] No `any`; typecheck, lint and Prettier clean
- [x] Tests from `testing.md` added and passing
- [ ] Matches the Figma design in light and dark mode, desktop and mobile — no Figma frame; light theme checked on desktop and mobile
- [x] No new dependency without justification — `qrcode.react`, `html-to-image` (approved in the plan)

## Findings

| # | Severity | Finding | Resolution |
| - | -------- | ------- | ---------- |
| 1 | Medium | Printing produced a second, blank page | Hidden page content is clipped in print |
| 2 | Medium | In the demo, the QR link resolves only in the browser that issued the pass (mock data is per browser) | Documented; needs the backend |
| 3 | Low | The certificate print rule sets every print to A4 landscape, so the card prints on A4 landscape | Left as is; the faces are still at true size |

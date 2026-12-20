# F-017 — Implementation plan

**Status:** Approved 2026-12-20 (the owner asked for the rename to be done directly, in the same change as F-016)

## 1. Requirement

Replace the word "Handbook" with "Notes" in everything a visitor or admin reads (see [feature.md](feature.md)).

## 2–7. Architecture, API, state, routing, validation

No changes. Text only: no endpoint, field, route, URL parameter, store or schema changes.

## 8. Files

| File | Change |
| ---- | ------ |
| `src/pages/marketing/Notes.tsx`, `src/pages/Home.tsx` | titles, card names, buttons |
| `src/pages/support/Support.tsx`, `ThankYou.tsx`, `src/pages/billing/OrderReceipt.tsx`, `src/pages/errors/NotFound.tsx`, `src/components/course/BuyCard.tsx` | links and buttons |
| `src/constants/plans.ts`, `help.ts`, `legal.ts`, `downloads.ts`, `src/components/billing/CurrentPlanCard.tsx`, `src/pages/marketing/Pricing.tsx` | copy; download file name |
| `src/components/admin/dialogs/NoteDialogs.tsx`, `src/pages/admin/sections/NotesSection.tsx`, `src/api/mock/db/admin.ts`, `dashboard.ts` | admin wording and seeded titles |
| `src/pages/Home.test.tsx`, `e2e/billing.spec.ts` | expected text and file name |

## 9. Testing

Existing tests updated for the new wording; full unit and e2e runs.

## 10. Risks

- The UI now differs from the Figma wording, on purpose.

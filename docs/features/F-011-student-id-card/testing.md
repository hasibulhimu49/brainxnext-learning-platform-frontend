# F-011 — Testing

## Automated

| Level | File | What it covers |
| ----- | ---- | -------------- |
| Unit (Vitest) | `src/api/mock/routes/studentId.test.ts` | not eligible (free only, lapsed Pro); issued on first purchase with a stable id and code; Pro = all-access; completed; suspended = inactive; photo saved, shown, removed, bad value rejected; needs a session; public lookup without a session, no photo or email; the printed id and made-up codes are not found |
| Unit (Vitest) | `src/lib/studentId.test.ts` | 1013 × 638 px face, initials, file names |
| Component (RTL) | `src/pages/account/StudentId.test.tsx` | not-eligible prompt; front with initials and photo prompt; flip to the QR side; course picker for several courses; photo replaces initials; All-Access for Pro; verification page for active, unknown and malformed codes |
| Component (RTL) | `src/components/learner/settings/ProfilePhoto.test.tsx` | wrong type and too large rejected; upload shows and stores the photo; remove |
| End-to-end (Playwright) | `e2e/student-id.spec.ts` | not eligible → buy a course → dashboard link → card → flip → front PNG is 1013 × 638 → verification link signed out shows Active (desktop and mobile) |
| End-to-end (Playwright) | `e2e/smoke.spec.ts` | `/student-id` (student) and `/verify/student/:code` (guest) render |

## Scenarios

- [x] Happy path
- [x] Validation errors (photo type and size, malformed code)
- [x] Not eligible, Active, Completed, Inactive, not found
- [x] Mobile (Pixel 7 project) and desktop layouts
- [ ] Dark theme (the card has fixed colours; the page around it was not checked by eye)

## Manual checks

- Screenshots of the card page (desktop, mobile), the verification page (mobile) and the downloaded front-and-back PNG.
- Print: a PDF printed from Chromium is one A4 landscape page with both faces about 85.4 mm wide; the navbar and page are hidden.
- Not checked: a real printer, Safari and Firefox print, scanning the QR code with a phone.

## Results

| Date | Command | Result |
| ---- | ------- | ------ |
| 2026-12-07 | `npm run typecheck && npm run lint && npm test` | clean; 54 files, 271 tests pass |
| 2026-12-07 | `npm run test:e2e` | 192 pass |

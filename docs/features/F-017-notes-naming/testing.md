# F-017 — Testing

## Automated

| Level | File | What it covers |
| ----- | ---- | -------------- |
| Component (RTL) | `src/pages/Home.test.tsx` | the Home preview shows "<Topic> Notes" |
| End-to-end (Playwright) | `e2e/billing.spec.ts` | donation → "Download the Python notes" → file `brainxnext-python-notes.pdf` |
| End-to-end (Playwright) | `e2e/smoke.spec.ts` | `/notes` heading "Free notes" |

## Manual checks

- `/notes` screenshot checked on 2026-12-20.

## Results

| Date | Command | Result |
| ---- | ------- | ------ |
| 2026-12-20 | `npm run typecheck && npm run lint && npm run format:check && npm test` | clean; 400 tests passed |
| 2026-12-20 | `npx playwright test --retries=0` | 228 passed, 4 skipped |

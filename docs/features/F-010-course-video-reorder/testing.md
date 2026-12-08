# F-010 — Testing

## Automated

| Level | File | What it covers |
| ----- | ---- | -------------- |
| Unit (Vitest) | `src/schemas/course.test.ts` | video link rule: empty, YouTube and Vimeo pass; no scheme, `http`, other hosts and look-alike hosts fail; the rule applies to drafts |
| Unit (Vitest) | `src/api/mock/routes/admin.test.ts` | video links and a new module / class order are saved; a bad link is rejected; a course stored before F-010 opens and saves |
| Component (RTL) | `src/pages/admin/AdminNewCourse.test.tsx` | saved link loads; bad link shows the message and blocks Save changes and Save draft; corrected link saves; arrow keys reorder modules and classes and the order is saved |
| End-to-end (Playwright) | `e2e/admin.spec.ts` ("F-010: …") | keyboard reorder of a class and a module, mouse drag of a module, class video link, save, reload shows the same order (desktop and mobile projects) |

## Scenarios

- [x] Happy path
- [x] Validation errors
- [x] Backend validation error (mock rejects a bad link)
- [x] Course stored before the change
- [ ] Dark theme (not checked by eye)
- [x] Mobile (Pixel 7 project) and desktop layouts

## Manual checks

- Screenshots of the curriculum card on desktop and mobile, light theme. There is no Figma frame for these controls.
- Not checked: dragging on a real touch device.

## Results

| Date | Command | Result |
| ---- | ------- | ------ |
| 2026-12-07 | `npm run typecheck && npm run lint && npm test` | clean; 50 files, 252 tests pass |
| 2026-12-07 | `npm run test:e2e` | 186 pass |

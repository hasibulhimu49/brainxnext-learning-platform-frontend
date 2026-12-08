# F-013 — Testing

## Automated

| Level | File | What it covers |
| ----- | ---- | -------------- |
| Unit (Vitest) | `src/lib/video.test.ts` | Mux player / stream links embed; type by MIME or extension; size limits and messages; size formatting |
| Unit (Vitest) | `src/schemas/course.test.ts` | A Mux link is a valid class video |
| Mock API (Vitest) | `src/api/mock/routes/videos.test.ts` | Admin only; ticket → PUT to the host with progress → Mux reference; used slot refused; wrong type, too big, empty refused; unknown or unfinished upload can't complete; cancel stops before any bytes count |
| Component (RTL) | `src/components/admin/VideoUpload.test.tsx` | Button beside the field, upload hands back the link, progress bar and size, button disabled while busy, type/size errors with no request, Cancel, host failure then Try again |
| End-to-end (Playwright) | `e2e/video-upload.spec.ts` | Course editor: wrong file refused, upload fills the class link. Roadmap editor: upload fills a sub-topic's URL, publish, the learner drawer plays it |

## Scenarios

- [x] Happy path (both editors)
- [x] Validation errors (type, size, empty) in the browser and in the API
- [x] Host failure, cancel, expired / used upload slot
- [x] Loading states (link, uploading %, finishing)
- [ ] Light and dark theme: uses tokens only; not separately screenshotted
- [x] Desktop layout (lesson row, narrow topic panel); the editors are desktop-first

## Manual checks

- Screenshots of the lesson row and of the topic panel mid-upload. The file name in the narrow panel moved to its own line after the first check.
- A real Mux upload needs the backend endpoints; only the mock host has been exercised.
- A `VITE_USE_MOCK_API=false` build contains neither the mock host nor its URL.

## Results

| Date | Command | Result |
| ---- | ------- | ------ |
| 2026-12-08 | `npm run typecheck && npm run lint && npm test` | clean; 338 tests passed |
| 2026-12-08 | `npm run test:e2e` | 208 passed, 4 skipped (desktop-only admin specs on mobile) |

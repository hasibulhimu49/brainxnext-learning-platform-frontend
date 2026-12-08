# F-013 — Review

**Reviewer:** Claude (self-review; needs a human review)
**Date:** 2026-12-08

## Checklist

- [x] Matches `feature.md` and the approved `implementation-plan.md`
- [ ] Uses only documented backend endpoints and fields. The upload endpoints are provisional mock endpoints, approved as an exception.
- [x] API calls go through `src/services` + TanStack Query (`useVideoUpload`). The host PUT lives in `src/api/upload.ts`.
- [x] Response types are explicit (`src/types/video.ts`); errors are `ApiError` (new codes `UPLOAD_CANCELLED`, `UPLOAD_FAILED`)
- [x] No Zustand; upload progress is local component state
- [x] The new fields reuse the existing RHF field (course) and graph state (roadmap)
- [x] No `any`; typecheck, lint and Prettier clean
- [x] Tests from `testing.md` added and passing
- [ ] Matches the Figma design. There is no frame; it uses the tokens.
- [x] No new dependency

## Findings

| # | Severity | Finding | Resolution |
| - | -------- | ------- | ---------- |
| 1 | Low | An interrupted large upload starts over | Accepted for v1; resumable upload (Mux UpChunk) would add a dependency |
| 2 | Info | Videos of deleted classes / sub-topics stay at Mux | Backend clean-up job, out of scope |
| 3 | Info | A host's signed URL is trusted as given (https only) | It comes from our own API |
| 4 | Fixed | A finished upload could land on the wrong class if classes were reordered during it | Calls the latest callback (ref) |
| 5 | Fixed | Collapsing a sub-topic or switching topic cancelled its upload silently | Fields are hidden, not removed; a closed field's upload says so (toast) |
| 6 | Fixed | Safari's `.m4v` (`video/x-m4v`) was refused | Mapped to MP4; unknown types fall back to the extension |
| 7 | Fixed | Cancel during "Finishing…" threw away a finished upload | Cancel is hidden once the file is at the host |
| 8 | Fixed | Save check and player disagreed (`www.vimeo.com` refused, `youtube.com/` accepted) | `isVideoLink` uses `videoEmbedUrl` |

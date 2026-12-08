# F-013 — Admin video upload

**Status:** Done — 2026-12-08
**Owner:** —
**Design:** no Figma frame; follows the admin editors' tokens
**Backend API docs:** none yet. The two endpoints below are provisional mock endpoints, approved as an exception (2026-12-08).

## Summary

An "Upload video" button sits beside every admin video link field. The video goes straight from the admin's browser to the streaming host, Mux. Only the resulting reference, a `https://player.mux.com/<playbackId>` link, is put in the field and saved. Raw video files never reach or stay on our web server.

## User stories

- As an admin, I want to upload a class or sub-topic video from my computer, so that I don't have to host it somewhere else first and paste a link.
- As an admin, I want to see the upload's progress and be able to cancel it, and to be told at once when a file is the wrong type or too big.
- As a learner, I want uploaded sub-topic videos to play in the roadmap drawer like YouTube or Vimeo ones.

## Screens and states

| Screen / route | States to handle |
| -------------- | ---------------- |
| `/admin/courses/new`, `/admin/courses/:id/edit`: each class's "Video link" row | idle, wrong file (no request), getting a link, uploading with % and Cancel, finishing, cancelled, failed with Try again, uploaded (Mux processing) |
| `/admin/roadmaps/…/edit`: a sub-topic's "Video URL" | the same |
| `/paths/:id` drawer | plays `player.mux.com` links in an iframe |

## Business rules

- **Accepted files:** MP4, MOV, WebM or MKV, from 1 byte up to 2 GB (`VIDEO_UPLOAD` in `src/constants/video.ts`). They are checked in the browser before any request, and again by the backend.
- **Upload path:** the browser asks our API for a one-time Mux direct-upload URL, then PUTs the file to that URL. That request carries no auth header and no base URL, so our session token never reaches the host. Finally the browser asks our API for the video's reference.
- **What is saved:** only the reference, in the existing `video` / `videoUrl` field. Typing or pasting a YouTube or Vimeo link still works.
- **Processing:** a fresh upload is still being processed by Mux. The UI says so; the link is saved anyway.
- **Leaving:** leaving the page or deleting the row stops an upload in progress.

## Backend API dependencies

None documented. Under Open questions.

## Out of scope

- Resuming an interrupted upload. Try again starts over.
- Deleting videos at Mux when a class or sub-topic is deleted (a backend job).
- The course player: it does not play lesson links yet.

## Open questions

- **The backend must build these endpoints** (provisional contract in `docs/project/api-guidelines.md`):
  - `POST /admin/videos/uploads`: `{ fileName, fileSize, mimeType }` → `{ uploadId, uploadUrl, method: "PUT", expiresAt }`. It creates a Mux direct upload with the secret token and checks type and size again.
  - `POST /admin/videos/uploads/:id/complete` → `{ videoId, playbackUrl, status }`. It reads the upload's `asset_id`, then the asset's public `playback_id`.
- Does the backend want signed playback (`playback_policy: signed`)? Then learners would need a token to play, and the saved reference would change.

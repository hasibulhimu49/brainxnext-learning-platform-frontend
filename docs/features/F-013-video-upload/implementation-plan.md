# F-013 — Implementation plan

**Status:** Approved (by the user, 2026-12-08)

> Do not start coding until this plan is approved.

## 1. Requirement

Add a small **Upload video** button next to each video URL field in the admin panel. This covers the lesson video link in the course editor and the sub-topic Video URL in the roadmap editor.

When the admin picks a file:

1. The file's type and size are checked first.
2. The file goes straight to the video streaming host, with a progress bar and a Cancel button.
3. The host's video reference is filled into the field.

The database stores only that reference. Raw video bytes never pass through or stay on our web server. The existing URL fields, roadmap features and admin features stay as they are: pasting a YouTube or Vimeo link still works.

## Decisions (2026-12-08)

- **Host: Mux.** The backend creates a Mux *direct upload* (`POST https://api.mux.com/video/v1/uploads` with its secret token) and passes its one-time `url` on. The browser PUTs the whole file there. After that, the backend reads the upload's `asset_id`, then the asset's public `playback_id`.
- **Saved reference:** `https://player.mux.com/<playbackId>`. It works both as a link and directly as the learner's iframe player. `isVideoLink` also accepts `stream.mux.com/<playbackId>(.m3u8)`, and `videoEmbedUrl` maps it to the player URL.
- **Mock endpoints:** approved, marked provisional until the backend documents its own.
- **Size limit:** 2 GB.

## 2. How the upload works (direct upload)

"Upload via a backend endpoint" is done as a **direct creator upload**. This is the pattern Mux, Cloudflare Stream and Bunny Stream all support, and it keeps the video bytes off our server.

```
Admin browser                    Our backend (/api/v1)                 Streaming host
     │ 1. POST /admin/videos/uploads  │                                     │
     │   { fileName, fileSize, mimeType }                                   │
     │ ─────────────────────────────► │ checks type/size, admin only        │
     │                                │ creates an upload with the host ───►│ (secret API key stays here)
     │ ◄───────────────────────────── │ { uploadId, uploadUrl, expiresAt }  │
     │ 2. PUT file bytes to uploadUrl (progress events)                     │
     │ ───────────────────────────────────────────────────────────────────► │
     │ 3. POST /admin/videos/uploads/:uploadId/complete                     │
     │ ─────────────────────────────► │ asks the host for the asset ──────► │
     │ ◄───────────────────────────── │ { videoId, playbackUrl, status }    │
     │ 4. field ← playbackUrl; saved with the lesson / roadmap as today     │
```

- **Step 2 goes to the host, not to us.** The host's signed `uploadUrl` is short-lived and single-use. Our session token is **not** sent to the host. This upload uses its own request with no auth header and no base URL.
- **What is saved:** only the reference, the host's playback URL (e.g. `https://stream.<host>/…/<videoId>`), stored in the same `video` / `videoUrl` field as today. No schema or DB shape change beyond accepting the new URL.
- **Processing:** a fresh upload can take a short time to become playable. `status: "processing"` shows a "Processing at the host — it plays once ready" note under the field. The reference is saved right away either way.

## 3. Backend API dependencies

**These endpoints are not documented yet.** They need the backend team's agreement. Until then they exist only in the mock API, marked provisional, like the roadmap endpoints were.

| Endpoint | Request | Response type (`src/types/video.ts`) | Error codes handled |
| -------- | ------- | ------------------------------------ | ------------------- |
| `POST /admin/videos/uploads` | `{ fileName, fileSize, mimeType }` | `VideoUploadTicket { uploadId, uploadUrl, method: "PUT", expiresAt }` | `401`, `403`, `422 VALIDATION_ERROR` (type/size), `503` (host unavailable) |
| `PUT <uploadUrl>` (host) | raw file bytes | — (2xx) | network error, 4xx/5xx → "Upload failed, try again" |
| `POST /admin/videos/uploads/:id/complete` | — | `UploadedVideo { videoId, playbackUrl, status: "processing" \| "ready" }` | `404` (unknown/expired upload), `422` |

**Mock API:** step 1 and step 3 are mocked. Step 2 is simulated in the mock with timed progress events. The file is never read or stored, and the mock returns a fake playback URL on the chosen host's domain.

## 4. Affected frontend features

- Course editor, lesson rows (`ModuleEditor.tsx`): an "Upload video" button beside the "Video link" input.
- Roadmap editor, sub-topic fields (`NodePanel.tsx` → `SubtopicItem`): the same button beside "Video URL".
- The learner roadmap drawer (`NodeDrawer.tsx` via `videoEmbedUrl`) plays the host's videos too.
- The lesson player is unchanged. It does not read the lesson link today.

## 5. State ownership

| State | Owner | Why |
| ----- | ----- | --- |
| Upload ticket / complete calls | TanStack Query mutations (`src/queries/admin.ts`: `useStartVideoUpload`, `useCompleteVideoUpload`) | Server calls |
| Progress %, phase (checking / uploading / finishing / done / error), abort controller | Local state in `VideoUploadButton` | One field's transient UI |
| The resulting URL | The existing form / graph state (RHF field or `updateSubtopic`) | Saved as today |

No Zustand.

## 6. Routing

None.

## 7. Validation

- **Client-side, before the request:**
  - **Type:** `video/mp4`, `video/quicktime` (.mov), `video/webm`, `video/x-matroska` (.mkv); an empty MIME type falls back to the extension.
  - **Size:** 1 byte to **2 GB**, kept in `VIDEO_UPLOAD` in `src/constants/video.ts`.
  - **Messages:** "Pick an MP4, MOV, WebM or MKV video." / "Videos can be up to 2 GB (this one is 3.1 GB)."
- **Backend checks again** (the mock does too) and returns `422` with the same messages.
- **`isVideoLink`** (`src/schemas/course.ts`) also accepts https URLs on the chosen host's playback domain. **`videoEmbedUrl`** (`src/lib/video.ts`) turns them into the host's iframe player URL.

## 8. Files

| File | Change |
| ---- | ------ |
| `src/constants/video.ts` | new: allowed types, max size, host playback domain |
| `src/types/video.ts` | new: `VideoUploadTicket`, `UploadedVideo` |
| `src/api/upload.ts` | new: `putFile(url, file, { onProgress, signal })`. A bare axios call with no auth or base URL. It lives in `src/api` so the lint rule holds. |
| `src/services/videoService.ts` | new: `startUpload`, `uploadToHost`, `completeUpload` |
| `src/queries/admin.ts` | two mutations |
| `src/lib/video.ts` (+ test) | `checkVideoFile(file)`, host embed URL, `formatBytes` |
| `src/schemas/course.ts` (+ test) | accept the host's playback URLs |
| `src/components/admin/VideoUploadButton.tsx` (+ test) | new: small outline button + hidden `<input type="file" accept="video/*">`, progress bar (`role="progressbar"`, %), file name and size, Cancel, error with Try again, "Processing" note; calls `onUploaded(url)` |
| `ModuleEditor.tsx`, `NodePanel.tsx` | place the button beside the URL input |
| `src/api/mock/routes/videos.ts` (+ test), `routes/index.ts` | mock endpoints + simulated host PUT |
| `index.html` | icon `upload` (if missing) |
| `docs/project/api-guidelines.md`, feature docs | endpoints, provisional note |

## 9. Testing

- **Unit:** file checks (type by MIME and by extension, size limits), host URL recognised and embedded.
- **Mock API:**
  - Admin only.
  - A bad type or size gets a `422`.
  - Start, then complete, returns a reference.
  - Completing an unknown upload gets a `404`.
- **Component (RTL):** pick a file and see progress, then the URL is filled in. A wrong type shows an error and makes no request. Cancel aborts the upload. A host failure offers Try again.
- **E2E:** upload a tiny generated `.mp4` in the course editor and the roadmap editor; the URL is filled in, then save.

## 10. Risks and open questions

1. ~~Which streaming host?~~ Mux (see Decisions).
2. **The backend must implement the two endpoints** and hold the host's secret key. The frontend never sees it.
3. Very large files over a slow connection: v1 has no resume after a dropped connection. Retry starts over. Resumable upload (tus, which would add a dependency) could follow.
4. A deleted lesson or sub-topic leaves its video at the host. Cleaning that up is a backend job, out of scope here.

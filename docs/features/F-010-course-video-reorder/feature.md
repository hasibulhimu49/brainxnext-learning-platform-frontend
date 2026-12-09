# F-010 — Course editor: class video link and drag-to-reorder curriculum

**Status:** Done — 2026-12-07
**Owner:**
**Design:** none — the Figma course editor has neither control; both are styled with the existing editor tokens
**Backend API docs:** not available yet (the admin course endpoints are mock-only and provisional)

## Summary

Admins can attach a video to each class in the course editor and reorder modules and classes by dragging, so a course can be built and rearranged without deleting and retyping rows.

## User stories

- As an admin, I want to paste a YouTube or Vimeo link on a class so that the class has a video.
- As an admin, I want to drag modules and classes into a new order so that I can restructure the curriculum.
- As an admin using only a keyboard, I want to reorder rows without a mouse (focus a row's handle, press the up or down arrow).

## Screens and states

| Screen / route | States to handle |
| -------------- | ---------------- |
| `/admin/courses/new`, `/admin/courses/:courseId/edit` | video link empty, valid, invalid; row idle, dragging, dropped; save error |
| `/admin/courses/:courseId` | class with and without a video (small indicator) |

## Business rules

- The video link is optional, on drafts and on published courses.
- When filled in, it must be an `https` YouTube (`youtube.com`, `youtu.be`) or Vimeo (`vimeo.com`) link.
- Order is the order of the `modules` and `lessons` arrays in the saved course. There is no separate index field.
- A class is reordered inside its own module; it cannot be dragged into another module.
- A new order is saved with the rest of the form (Save draft / Publish / Save changes), like every other edit on this page.

## Backend API dependencies

| Method | Endpoint (from backend docs) | Used for |
| ------ | ---------------------------- | -------- |
| —      | none documented              | —        |

The existing provisional mock endpoints `POST /admin/courses` and `PATCH /admin/courses/:id` carry the new field and the new order. No endpoint is added.

## Out of scope

- Uploading video files (there is no upload endpoint or storage).
- Playing the linked video in the learner player (`PlayerVideo` is still a placeholder frame).
- Moving a class from one module to another.

## Open questions

- Backend field name and shape for a class video, and whether the backend wants an explicit order index.
- Whether a published course should require a video on every class.

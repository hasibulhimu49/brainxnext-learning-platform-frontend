# F-011 — Student ID card

**Status:** Done — 2026-12-07
**Owner:**
**Design:** none — there is no Figma frame; the card uses the existing brand tokens, logo and certificate styling
**Backend API docs:** not available yet (everything here runs on the mock API)

## Summary

Paying students get a personal "Student Learning Pass": a credit-card-sized ID with their name, profile photo, course and ID number, which they can view, flip, download as an image and print. A QR code on the back opens a public page that confirms the pass is genuine.

## User stories

- As a paying student, I want to see my ID card so that I have proof of membership.
- As a student, I want to download the card as an image so that I can share it.
- As a student, I want to print the card at real card size so that it fits a wallet or badge holder.
- As a student, I want my profile photo on the card so that I set it once.
- As anyone with the QR code, I want to check that a pass is genuine and current.

## Screens and states

| Screen / route | States to handle |
| -------------- | ---------------- |
| `/student-id` (signed in) | loading, error, not eligible (prompt), card front / back, one course, several courses, Pro member, no photo |
| `/settings` (Profile tab) | no photo, photo set, uploading, wrong file type, file too large, remove photo |
| `/verify/student/:code` (public) | checking, Active, Completed, Inactive, not found |
| `/dashboard` | link to the card for eligible students |

## Business rules

- **Who gets a card:** a student with at least one purchased course, or a Pro plan that is active or still inside its paid period. Free-course-only students see a prompt with links to the catalog and pricing.
- **Photo:** the card shows the profile photo. With none set it shows the student's initials and a link to the profile settings. The card has no upload of its own.
- **Course line:** Pro members see "All-Access Member". Other students see their purchased course; with several, a dropdown picks which one is shown.
- **ID number:** `STU-<year issued>-<4 digits>`, created once when the student first becomes eligible and never changed.
- **Dates:** the card shows the enrolment date of the course shown (for Pro, the date the plan started).
- **Status:** Active = Pro in its paid period, or at least one purchased course not yet finished. Completed = every purchased course finished and no Pro. Inactive = no longer eligible, or the account is suspended.
- **Verification link:** uses a random code, not the ID number, so passes cannot be found by guessing. The page shows name, ID number, issue date, status and course names. It never shows the photo or email.
- **Size:** 85.6 mm × 53.98 mm (CR80). The PNG is 1013 × 638 px per side (300 dpi).

## Backend API dependencies

| Method | Endpoint (from backend docs) | Used for |
| ------ | ---------------------------- | -------- |
| —      | none documented              | —        |

Provisional mock endpoints are listed in the implementation plan.

## Out of scope

- A generated PDF file and crop marks (the Print button covers "Save as PDF").
- A manual crop tool (the photo is cropped to a centred square automatically).
- Admin screens for issuing or revoking passes.
- Real image storage.

## Open questions

- Backend endpoints, field names and image storage for all of the above.
- Whether a refunded purchase should make a pass Inactive straight away (the mock follows current enrolments).

# F-017 — "Notes" instead of "Handbook"

**Status:** Done — 2026-12-20
**Owner:**
**Design:** the Figma exports say "Handbook"; this is a wording change asked for by the product owner on 2026-12-20.
**Backend API docs:** not available yet. No endpoint or field changes.

## Summary

The section is called "Notes", but its items were called "Handbooks" ("Python Handbook"). One thing had two names. Everything a visitor reads now says "Notes" ("Python Notes"): shorter, friendlier, and the word students already use.

## User stories

- As a learner, I want the Notes page and the things on it to share one name, so I'm not left wondering whether a "handbook" is something else.

## Screens and states

| Screen / route | Change |
| -------------- | ------ |
| `/notes` | Title "Free notes"; cards "<Topic> Notes"; "Request notes" |
| `/` Home | "FREE NOTES", "<Topic> Notes", "Browse all notes" |
| `/support`, `/thank-you` | "Download the <Topic> notes", "Back to notes" |
| Course page, receipt, 404, pricing, help, terms, plan cards | "notes" wherever "handbook" was written |
| Admin → Notes | Seeded titles "<Topic> Notes"; dialog and empty-state wording |

## Business rules

- The downloaded file is named `brainxnext-<topic>-notes.pdf`.
- Wording only. Links keep working: the `?handbook=` URL parameter, the `/handbooks` endpoint and the `handbook` field on courses are unchanged (provisional mock API; the backend docs decide their final names).

## Backend API dependencies

| Method | Endpoint (from backend docs) | Used for |
| ------ | ---------------------------- | -------- |
| —      | none documented              | —        |

## Out of scope

- Renaming code identifiers, the URL parameter or the provisional endpoint.
- Changing what the notes contain.

## Open questions

- The Figma file still says "Handbook"; update it to match if the design is revised.

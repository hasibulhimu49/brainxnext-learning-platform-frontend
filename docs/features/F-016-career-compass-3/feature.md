# F-016 — Career Compass 3: compare careers, common questions, projects to build

**Status:** Done — 2026-12-20
**Owner:**
**Design:** none. No Figma frame exists, so it uses the tokens and card styles of F-014 and F-015.
**Backend API docs:** not available yet. No new endpoints; see the implementation plan.

## Summary

F-014 helps people choose a roadmap and F-015 helps them follow it. This feature clears up three doubts that are left:

- "I'm stuck between two careers." → compare them side by side.
- "Is this even for me? Do I need a CSE degree? Is it too late?" → honest answers to the common questions, on each roadmap.
- "I've learned it, so what do I build?" → project ideas for each roadmap.

## User stories

- As someone stuck between two or three careers, I want to see them side by side (the work, demand, salary, time, effort), so I can pick one.
- As a quiz taker, I want to compare my matches in one click.
- As a doubtful learner, I want straight answers to the worries everyone has about a career, so a myth doesn't stop me.
- As a learner, I want to know what to build at each stage, so I have a portfolio when I apply.
- As an admin, I want to manage each roadmap's common questions and project ideas.

## Screens and states

| Screen / route | States to handle |
| -------------- | ---------------- |
| `/paths/compare?ids=a.b.c` (new) | Two or three published roadmaps in columns; rows as listed under the business rules. Pickers to change or add a roadmap, and remove one. States: fewer than two chosen (pickers plus a hint), unknown or draft ids in the link (ignored), loading, error. On phones the table scrolls sideways with the row labels fixed. |
| `/paths/find` result (changed) | "Compare these" button when there are two or more matches; opens the compare page with them. |
| `/paths` (changed) | "Compare careers" link next to the quiz banner. |
| `/paths/:pathId` (changed) | "Compare with another career" link on the career card. New "Common questions" section (each question opens to its answer) and "Projects to build" section (cards grouped by level, with the skills each one practises). Both are hidden when empty. |
| Admin roadmap editor (changed) | Career card gains "Common questions" (up to 8) and "Projects to build" (up to 6): add, edit, delete, reorder. |

## Business rules

- **Compare:**
  - Only published roadmaps. Two at least, three at most. The choice lives in the URL, so a comparison can be shared.
  - Rows: level; what the job is like; demand; ways of working; time to job-ready; salary at each level (only with a source, as on the career card); topics; courses and free courses; course hours; "at your pace" weeks when the learner has chosen hours a week (F-015).
  - A value a roadmap doesn't have is shown as "—", never guessed.
  - No "winner" is highlighted. The page helps people weigh; it doesn't choose for them.
- **Common questions:** a question (up to 160 characters) and an answer (up to 600). Plain text. Published roadmaps need both filled in.
- **Projects:** a title, a level (Beginner, Intermediate, Advanced), a short description and up to 5 skills. Shown in level order. They are ideas, not graded assignments: nothing is submitted or saved.
- **Seeded content:** every seeded roadmap gets 4–5 common questions and 3 projects.
  - Answers are honest and make no promises: no "guaranteed job", no claims about specific employers.
  - They are a first draft written for the demo, and the team should review them before launch.

## Backend API dependencies

| Method | Endpoint (from backend docs) | Used for |
| ------ | ---------------------------- | -------- |
| —      | none documented              | —        |

This feature reuses the provisional roadmap endpoints (F-012) and F-014's `career` field, which gains `faqs` and `projects`.

## Out of scope

- A Bangla version of the site: it needs translations of everything and a team decision.
- A "Not sure" answer in the quiz, a jargon glossary, a career-switcher page and a job-ready checklist. Good next steps; kept out to keep this change small.
- Mentors, alumni stories, community Q&A and a job board (they need a backend and real content, as in F-015).
- Submitting or reviewing projects.

## Open questions

- Team review of the seeded questions, answers and project ideas.
- Real salary figures and a source (carried over from F-014).

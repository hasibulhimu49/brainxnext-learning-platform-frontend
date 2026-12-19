# F-014 — Career Compass: find your roadmap, and what the career is like

**Status:** Done — 2026-12-19 (phase 1 / MVP)
**Owner:**
**Design:** none. No Figma frame exists, so it uses the existing tokens, `HeroBand`, card, pill and button styles of `/paths`.
**Backend API docs:** not available yet. The career fields are provisional mock data, as in F-008 and F-012.

## Summary

Final-year students, and people a few years into their careers, often don't know which career to aim for. Today the roadmaps answer only "how do I learn X?". This feature answers the earlier questions: "which X suits me?" and "what is that job actually like?".

It adds three things:

- a short quiz that suggests matching roadmaps;
- a career section on every roadmap page;
- admin fields to maintain that career information.

## User stories

- As a confused student, I want to answer a few simple questions and get two or three careers that fit me, with the reasons, so that I know where to start.
- As a learner, I want to see how long a suggested roadmap takes at the hours I can give each week.
- As a learner, I want each roadmap to tell me what the job is like day to day, how much demand there is, the ways people work in it (office, remote, freelance), how long it takes to become job-ready, and, where we have trustworthy data, the salary ranges.
- As a visitor on `/paths`, I want an obvious way into the quiz when I'm not sure which roadmap to pick.
- As an admin, I want to edit a roadmap's career information and choose which quiz traits it matches, so that new roadmaps take part in the quiz without code changes.

## Screens and states

| Screen / route | States to handle |
| -------------- | ---------------- |
| `/paths` (changed) | New banner above the list: "Not sure which roadmap? Take the 2-minute quiz" → `/paths/find` |
| `/paths/find` (new) | Intro; one question at a time, with a progress bar and Back; result (2–3 matches); no match (roadmaps without traits, or no published roadmaps); loading and error for the roadmaps query; Retake |
| `/paths/:pathId` (changed) | New "About this career" card below the hero, shown only when career information exists. Each row is hidden when its value is empty. |
| `/admin/roadmaps/new`, `/:id/edit` (changed) | New "Career" card in the editor, with validation errors for each field |

## Business rules

- **Quiz** (questions are fixed in the frontend, in `src/constants/career.ts`):
  - There are 8 single-choice questions. Answering one moves to the next, and Back is allowed.
  - Each answer carries one or two **traits** from a fixed list: `logic`, `build`, `visual`, `data`, `people`, `research`.
  - Two answers are special. "How much coding have you done?" adjusts the match with the roadmap's level. "Hours per week" is used only for the time estimate.
  - Every **published roadmap with at least one trait** is scored. Its score is the number of answers whose traits overlap the roadmap's traits, plus the level fit. Roadmaps without traits are never suggested.
  - The result shows the top 3, labelled "Strong match", "Good match" or "Worth a look". We show labels, not percentages, because a percentage would suggest more precision than a short quiz has.
  - Each match explains itself with up to two of the user's own answers ("Because you said: …").
  - Each match shows a time estimate, "about N weeks at H hours a week". It comes from the roadmap's course hours (the same `totalHours` as on the roadmap page) divided by the chosen hours per week.
  - Answers live in the URL (`/paths/find?a=…`), so refreshing keeps the result and it can be shared. Nothing is sent to the server, and nothing is stored.
- **Career information** (optional on each roadmap):
  - **Day to day:** up to 600 characters.
  - **Demand:** High, Growing, Steady, or not set.
  - **Ways of working:** any of Office, Remote and Freelance.
  - **Months to job-ready:** a minimum and a maximum.
  - **Salary:** monthly ranges in ৳ for Fresher, Mid and Senior, each optional.
  - **Source:** one line saying where the salary figures come from.
  - **Quiz traits:** 0 to 3.
- **Salary is shown only with a source.** Publishing is blocked when any salary range is filled but the source is empty, and a range's minimum must not be above its maximum. Under the salary rows the page shows "Source: …".
- Career information is not required to publish a roadmap. Without it, the career card doesn't show and the quiz never suggests the roadmap.
- The result page ends with a short, supportive line ("Feeling unsure is normal; most people change direction at least once") and a link to `/support`. It is not mental-health advice (see the open questions about a helpline).
- `find` is a reserved roadmap id, so an admin roadmap titled "Find" gets `find-2`.

## Backend API dependencies

| Method | Endpoint (from backend docs) | Used for |
| ------ | ---------------------------- | -------- |
| —      | none documented              | —        |

Provisional changes are listed in the implementation plan. The existing mock roadmap endpoints gain a `career` field, and no new endpoint is added.

## Out of scope (later phases, from the discussion on 2026-12-19)

- Home page section and dashboard card ("Find your path" / "This week's topics").
- "I already know this" skip and skill-gap view for experienced people.
- Weekly study plan.
- A "Career advice" mode in Next AI, and mock interviews.
- Mentors, alumni stories and a job board.
- Saving quiz results to the account.

## Open questions

- **Salary figures.** Who provides real Bangladesh salary ranges, and from which source? Since 2026-12-19 the seeded roadmaps carry **sample** salaries, and their source says "Sample figures for the demo, not real market data". Replace them with real figures before launch.
- **Demand and job-ready months.** These seeded values are editorial estimates. Someone should confirm them.
- **Helpline.** Should the result page link to an emotional-support helpline in Bangladesh, such as Kaan Pete Roi? If yes, we need verified contact details from the team. Until then it links only to `/support`.
- The backend shape for `career`, and whether the quiz should later move to the server so it can be edited without a deploy.

# F-015 — Career Compass, phases 2 and 3: skill check, study plan, interview practice, Next AI, entry points

**Status:** Done — 2026-12-19
**Owner:**
**Design:** none. No Figma frame exists, so it uses the tokens and card styles of `/paths` and F-014.
**Backend API docs:** not available yet. No new endpoints; see the implementation plan.

## Summary

F-014 helps people choose a roadmap. This feature helps them follow it.

- People with experience skip what they already know and see the gap that is left.
- Everyone gets a weekly plan at their own pace and can practise interview questions.
- Next AI points confused learners to the quiz.
- The Home page and the dashboard link into all of this.

## User stories

- As someone with experience, I want to tick the topics I already know, so the roadmap shows only what is left and how long it will take.
- As a learner, I want to set a roadmap as my goal with the hours I can give each week, so I get a week-by-week plan and see "this week's topics" on my dashboard.
- As a learner close to job hunting, I want to practise the interview questions for my roadmap and compare my answer with the key points.
- As a confused learner, I want to tell Next AI that I don't know what to do, and get pointed to the quiz and the roadmaps.
- As a visitor, I want the Home page to tell me that help choosing a career exists.
- As an admin, I want to manage each roadmap's interview questions.

## Screens and states

| Screen / route | States to handle |
| -------------- | ---------------- |
| `/paths/:pathId` (changed) | New "Already know some of this?" button, which opens the skill-check dialog. New "Make this my goal" card, with an hours-a-week choice. Skill-gap line: "N topics left · about W weeks at H h/week". Guests are asked to log in. |
| Skill-check dialog (on `/paths/:pathId`) | List of topics in learning order. Ticking one also ticks its prerequisites. Save, with saving and save-error states. |
| `/paths/:pathId/plan` (new) | The goal roadmap's remaining topics grouped into weeks (week 1 = this week), with done, current and upcoming weeks. States: not my goal (offer to set it), everything done, guest. |
| `/paths/:pathId/interview` (new) | Interview practice: one question at a time. "Show key points" reveals them, and "I got it / Need practice" rates the answer. A summary comes at the end. States: no questions (link back), loading, error. |
| `/dashboard` (changed) | Career card. No goal set: "Find your path" (quiz link). Goal set: roadmap, progress, this week's topics and a link to the plan. |
| `/` Home (changed) | New section: "Final year, not sure what's next?", with links to the quiz and the roadmaps. |
| Next AI widget (changed) | A new starter, "Help me choose a career". Career and confusion questions get a reply that links to the quiz and the roadmaps. |
| Admin roadmap editor (changed) | Career card gains "Interview questions": up to 15, each a question with up to 5 key points. Add, edit, delete and reorder them. |

## Business rules

- **Skill check:**
  - "I know this" uses the existing progress endpoint, so a known topic counts as **completed**.
  - Ticking a topic also ticks every prerequisite above it, and a topic with sub-topics is completed by ticking all of them. Saves go in learning order, so the existing lock check passes.
  - Unticking only marks that one item incomplete again.
  - Completions that come from finished courses can't be unticked here.
- **Goal and pace:**
  - There is one goal roadmap at a time, with hours a week (3–5, 6–10, 11–20 or 20+, the same choices as the quiz).
  - Taking the quiz fills in the hours. Setting a new goal replaces the old one.
- **Weekly plan:**
  - Remaining topics in learning order are packed into weeks by their hours:
    - a topic linked to a whole course takes that course's hours;
    - a topic linked to a lesson, or not linked at all, takes **2 hours**, shown as an estimate;
    - a topic with sub-topics takes 1 hour per sub-topic left, unless it is linked to a course.
  - A topic longer than one week spans several weeks.
  - Week 1 is always this week (starting today). The plan re-packs whatever is left each time, so falling behind just moves it along; there is no "overdue" pressure.
- **Interview practice:**
  - Questions come from the roadmap's career information.
  - Nothing is graded and nothing is saved. Next AI doesn't grade answers until a real AI backend exists.
- **Next AI:** the demo assistant recognises career questions ("what should I do", "confused", "which career", "switch job"). When a message sounds like distress ("depressed", "hopeless"), the reply is gentle, says it is not a counsellor, suggests talking to someone they trust or a professional, and links to `/support`. A message about self-harm gets the Bangladesh emergency number (999) and a nudge to reach someone they trust. No other helpline is listed until verified details are provided (F-014 open question).
- **Seeded interview questions** are general, well-known questions for each role. No company names and no claims about specific employers.

## Backend API dependencies

| Method | Endpoint (from backend docs) | Used for |
| ------ | ---------------------------- | -------- |
| —      | none documented              | —        |

This feature reuses the provisional F-012 endpoints (`PUT /me/paths/:id/progress`), F-014's `career` field (gaining `interview`), and F-005's `POST /assistant/chat`.

## Out of scope

- Mentors and booking sessions, alumni stories, and a job board. These need real people, real stories or job data, and scheduling or payments. Fake versions would mislead learners. See the open questions.
- AI grading of interview answers.
- Syncing the goal and plan across devices. This needs a backend endpoint (see the open questions).

## Open questions

- Backend endpoints to store the goal, hours a week and quiz answers on the account. Until they exist, these stay in the browser.
- Real content for mentors, alumni stories and jobs, if the team wants those sections later.
- A verified helpline (carried over from F-014).

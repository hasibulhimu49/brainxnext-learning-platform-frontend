# F-012 — Roadmap skill tree and admin roadmap editor

**Status:** Done — 2026-12-07 (sub-topics added the same day, then reworked into per-topic checklists)
**Owner:**
**Design:** none — no Figma frame exists for a node graph; it uses the existing tokens, card and pill styles
**Backend API docs:** not available yet (the roadmap endpoints are mock-only and provisional, as in F-008)

## Summary

Each career roadmap becomes an interactive node graph: topics connected by prerequisite lines that branch and join, with zoom and pan. Each node shows whether the learner has completed it, is working on it, can start it, or still has prerequisites to finish. Clicking a node opens a drawer with its details, a linked course or lesson, and a "Mark complete" button. Admins get an editor to build these graphs and publish them.

## User stories

- As a learner, I want to see a roadmap as a branching tree so that I understand what to learn and in what order.
- As a learner, I want to zoom and pan around a large roadmap.
- As a learner, I want each topic to show its state (Completed, In progress, Available, Locked) so that I know where I am.
- As a learner, I want to open a topic to read about it, jump to its course or lesson, and mark it complete.
- As a learner on a phone, I want a list view, because a large graph is hard to use on a small screen.
- As an admin, I want to add, edit, delete and drag topics, and connect them as prerequisites.
- As an admin, I want to keep a roadmap as a draft until it is ready, then publish or unpublish it.
- As an admin, I want to break a topic into an ordered list of sub-topics, each with its own description, course or video, and reorder or delete them inside the topic's editor.
- As a learner, I want a clean tree of main topics, and a checklist of each topic's sub-topics in its drawer that I can tick off, with the topic completing when all are done.

## Screens and states

| Screen / route | States to handle |
| -------------- | ---------------- |
| `/paths` (existing list) | loading, error, published roadmaps only |
| `/paths/:pathId` (upgraded) | loading, not found / draft, tree view, list view, guest (no progress), signed in |
| Node drawer (on `/paths/:pathId`) | each node state, with and without a linked course or lesson, guest, saving, save error |
| `/admin/roadmaps` (new admin section) | loading, empty, list with Draft / Published |
| `/admin/roadmaps/new`, `/admin/roadmaps/:id/edit` (new) | empty canvas, node selected, edge selected, invalid connection, unsaved changes, save error, publish blocked by errors |

## Business rules

- **Node states** for the signed-in learner:
  - **Completed:** marked complete, or its linked course (or linked lesson) is completed.
  - **Locked:** at least one prerequisite (parent node) is not completed.
  - **In progress:** its linked course has been started (or, for a lesson node, that lesson is the one last opened). A started node shows In progress even when a prerequisite is missing, because the lock is soft.
  - **Available:** not locked and not started. (The brief listed three states; a fourth is needed for "you can start this now".)
- Locked is a soft lock. A learner can still open a locked node and follow its course link, but "Mark complete" is disabled until the prerequisites are done.
- "Mark complete" records the node only. It never changes course or lesson progress. It can be undone ("Mark incomplete").
- Guests see every node as Available or Locked by structure only, and the drawer asks them to log in to track progress.
- A connection always goes from a prerequisite (parent) to the topic that needs it (child). The editor refuses self-links, duplicates and anything that would create a loop.
- Only **published** roadmaps appear on `/paths`. A draft's public link shows "Roadmap not found".
- **Publishing** needs a title, a tagline, at least one node, a title on every node, and valid course or lesson links. Drafts save at any time.
- **Sub-topics:** a topic may hold an ordered checklist of up to 12 sub-topics (title, description, an optional course or lesson, an optional YouTube or Vimeo video). They are not nodes on the tree and take no part in prerequisite links.
  - The tree and the list show only topics. A topic with sub-topics carries a badge: "2/5" with a mini bar for a signed-in learner, "N sub-topics" in the editor.
  - Clicking a topic opens the drawer with its details and the checklist. Opening a sub-topic shows its description, its video (played in the drawer) and its linked course or lesson; its tick box marks it complete.
  - A sub-topic shares its topic's lock: it can't be ticked while the topic's prerequisites aren't done. Finishing its linked lesson or course ticks it without a mark.
  - A topic with sub-topics completes when all of them are done (it has no Mark complete of its own); finishing its own linked course still completes it. The overall progress counts topics ("5/8 topics").
  - In the editor's topic panel, admins add, edit, drag (or arrow-key) to reorder and delete sub-topics. Deleting a topic deletes its checklist; Undo brings it back.
- The existing "Start / Continue" and "Add N paid courses to cart" actions stay. They use the course-linked nodes in prerequisite order.

## Backend API dependencies

| Method | Endpoint (from backend docs) | Used for |
| ------ | ---------------------------- | -------- |
| —      | none documented              | —        |

Provisional mock endpoints are listed in the implementation plan.

## Out of scope

- Several learners editing one roadmap at the same time.
- Version history or undo after a save. (Undo inside the editor before saving is in scope.)
- Automatic layout. Admins place nodes; the seeded roadmaps come laid out.
- Comments, resources or external links on nodes beyond one linked course or lesson.

## Open questions

- Backend shapes for roadmaps, nodes, prerequisite links and per-learner node progress.
- Whether a node's "Mark complete" should ever count towards course completion or certificates.

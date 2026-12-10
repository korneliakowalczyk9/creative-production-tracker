# Creative Production Tracker

A side project: a sketch of how one product's creative production could be run from a single table. The example is a fictional paid social campaign for an AI product, with ten made-up creatives, each with a creator, an editor and a launch hand-off.

It's a proposed workflow concept, not a real system. Everything is invented sample data, and nothing is sent to a backend. Changes are saved in this browser with localStorage. Use **Reset demo data** to return every creative to the original fictional examples. 

Prototype coded using AI assisted development.

## Try it
Link: https://korneliakowalczyk9.github.io/creative-production-tracker/

or

Open `index.html` in your browser. If you'd rather use a local server, serve this folder with any static file server and open it.

## How it works

**The table is the whole tool.** Each row is one creative. The first three columns (ID, concept and status) stay put while you scroll sideways, so you never lose track of which row you're reading.

**Status and Production Stage are separate on purpose.**
- *Status* is the health of the creative: On Track, At Risk, Blocked, Completed or Dropped.
- *Production Stage* is where it sits in the workflow: Briefed, In Production, Editing, Review, Revisions, Approved, QA, Ready for Growth or Live.

You can change either one straight from the table and each has its own filter. A creative can be in Editing and At Risk, or in Revisions and perfectly On Track. You can narrow the table by creator, editor, format and push week as well as by status or stage.

**Every row says why.** If something is At Risk, Blocked or Dropped, you're asked for a short reason and it shows in the Status Note column with the date it started. On Track and Completed rows show the next step instead, so an old reason never hangs around after the problem is gone.

**Some changes are blocked because they wouldn't make sense.**
- Completed means the creative is Live and the handoff is complete. A creative can only be Completed once its Production Stage is Live.
- Completed and Dropped creatives are locked until you change their status.
- Revisions can only follow a review.

If you try one of these, you'll get a short message explaining why.

**Revisions keep their history.** Moving a creative into Revisions doesn't overwrite anything. The old version and its feedback stay, a new version starts and the detail panel shows the full history. You can add editing feedback at a video timecode (like `00:00:12`); the app also records the real date and time the feedback was added. Both details remain visible in later versions.

**Activity is visible, not hidden.** The creative detail panel includes an Activity History section with status, stage and push-week changes, plus added feedback and other actions. New events show the actual date and time. Older fictional seed events retain their date and clearly note when no time was originally recorded.

**Work ships in weekly pushes.** Every creative belongs to a numbered ISO week, shown with its Monday–Friday date range (for example, "Week 50 · 7–11 Dec"). Its deadline is the Friday of that week. You can filter by week, or move a creative to another week from its detail panel. Moves are written to its change history.

**Deadlines and launch status take care of themselves.**
- Open creatives show "Due in Nd" in the last three days and "Nd overdue" afterwards. Completed and Dropped ones are never flagged.
- Final Export and Launch Status come from the stage, version and push week, so they can't disagree with the row. Export names are illustrative file references, not working links or downloadable files. Launch Status runs from Not started, through Awaiting handoff and Queued for push, to Live in ad set. A creative that's still open after its push week shows Missed weekly push, and a dropped one shows Not planned.

**The numbers above the table** are counted from the same records as the table. Stage counts never overlap, and At Risk, Blocked and Overdue are flags that cut across stages.

## What's in the folder

- `index.html`: the page layout
- `styles.css`: the styling
- `script.js`: the sample data and all the behaviour

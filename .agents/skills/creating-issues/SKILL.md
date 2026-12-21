---
name: creating-issues
description: Create a new numbered Markdown issue in docs/issues/ from docs/issues/TEMPLATE.md, with the next free number, a correct meta line (Status, Type, Journey, Effort), linked L2 requirements and design, the definition-of-done checklist, and an entry in docs/issues/README.md and any parent epic. Use whenever the user asks to create, file, open, log, add or write up an issue, ticket, task, bug, story, slice or epic, or says "track this", "make an issue for X" or "add this to the backlog" — in this repo issues are never GitHub Issues. If they also want it built now, use creating-and-implementing-issues instead.
---

# Creating an issue

Issues are Markdown files in `docs/issues/`, read by the Issues Viewer (see the `creating-issues-viewer` skill if `tools/issues-viewer` is missing). Don't use GitHub Issues.

## Steps

1. **Read the conventions** in `docs/issues/README.md` and the template `docs/issues/TEMPLATE.md`. They win over this skill if they differ.
2. **Pick the number.** `ls docs/issues | grep -E '^[0-9]{3}-' | sort | tail -1` and add one, zero-padded to three digits. Numbers are identities: never reuse or fill a gap someone else left.
3. **Name the file** `NNN-short-kebab-slug.md`, the slug from the title in a few words.
4. **Fill the template:**
   - Title `# NNN — Title`, a short imperative or noun phrase.
   - Meta line `**Status:** Open · **Type:** Slice|Epic · **Journey:** Jxx|n/a · **Effort:** N day(s)`. Choose the journey from `docs/journeys.md`; estimate effort in days honestly (a slice should be ≤ 3 days, otherwise split it or make an epic).
   - **Goal**: one or two sentences on the user-visible outcome, not the implementation.
   - **Requirements**: link existing L2 entries in `docs/specs/L2.md` by anchor. If none exist yet, write `- To be added (L2-NNN)` — adding requirements is step 1 of implementing, not of filing.
   - **Design**: link the detailed design under `docs/detailed-designs/` if one exists, otherwise say it is to be written.
   - **Definition of done**: keep all eight items. For a change with no visible effect, mark steps 3–5 `N/A — <reason>` now if it is already clear.
   - **Notes**: context, constraints, links, the user's own words about the problem.
   - An **epic** lists its child issues as a checklist of links instead of a definition of done, and has no effort of its own beyond the sum.
5. **Link it in:** add a row or line for the issue in `docs/issues/README.md` where issues are listed (follow the existing format), and if it belongs to an epic, add it to that epic's checklist. Check `docs/issues/STREAMS.md` too if it groups issues.
6. **Check** the meta line parses: exactly one line contains `**Status:**`, fields separated by ` · `.
7. **Commit only if asked** or if this is part of implementing. Filing an issue alone is a docs change; when committing, use `NNN: open issue — Title` and push to `main` (no branches, no PRs) after `npm test`.

Tell the user the issue number, title and file path when done.

---
name: implementing-issues
description: Implement an existing numbered issue from docs/issues/ end to end, following docs/definition-of-done.md in order — L1/L2 requirements, journeys, Magic Patterns design, HTML mocks and design system for UI work, detailed design, then ATDD in thin slices starting from a failing acceptance test — and close it out by updating statuses, ticking the checklist, running npm test, committing "NNN: ..." and pushing straight to main. Use whenever the user says "implement issue 42", "do 129", "work on the next issue", "pick up an open issue", "finish NNN" or points at a docs/issues file and wants it built.
---

# Implementing an issue

The issue is done only when every applicable step of `docs/definition-of-done.md` is complete, in order. Read that file and `AGENTS.md` first; they are the authority and this skill is the route through them.

## 0. Load the issue

- Find it: `ls docs/issues | grep '^NNN-'`. For "the next issue", pick the lowest-numbered `Open` slice whose dependencies (listed in Notes or its epic) are completed, and say which one you picked.
- Read the issue, its linked L2 requirements, design and epic. Note what is already ticked; resume from the first unticked step rather than redoing finished ones.
- Check `git status`: unrelated uncommitted work belongs to someone else. Leave it out of your commits.

## 1–8. Definition of done

1. **Requirements** — use the `engineering-requirements` skill to add or update L1/L2 in `docs/specs/`. Every L2 needs acceptance criteria and a status. Link them in the issue.
2. **Journeys** — update `docs/journeys.md` at the start: the journey, its effort and completion %.
3. **Magic Patterns (UI only)** — every affected screen, dialog and state must exist in the "Tutti Peer Network Branding" file. Specs decide behaviour, Magic Patterns decides look. If a screen is missing, build it there yourself and link it.
4. **HTML mocks (UI only)** — `writing-html-mocks` skill: every state, both themes, phone and desktop, matching the design.
5. **Design system (UI only)** — `extracting-design-systems` skill for any new or changed component/token. Every component in `docs/design-system/components` must exist in `frontend/projects/components`. No unit tests here.
6. **Detailed design** — `writing-software-design-documents` skill, in `docs/detailed-designs/<subsystem>/<feature>/`, before code.
7. **ATDD** — `implementing-incrementally` skill. Per slice: write an acceptance test from an L2 criterion, run it and watch it fail for the expected reason, write the least code to pass, refactor. Angular: one folder per component with separate `.ts/.html/.scss`; BEM classes with design tokens; no utility frameworks. Run `npm test` and get it green.
8. **Close the loop** — set each L2 status to Implemented or Partial (say what is missing); bring journeys to final effort/%; set the issue's `**Status:** Completed` and tick its checklist; tick it in its epic and update `docs/issues/README.md` if it shows status.

Mark steps that don't apply `N/A — <reason>` in the issue (e.g. steps 3–5 for backend-only work). Don't skip a step silently.

## Commit and push

- `npm test` must pass before the push. If it fails, fix it; don't push red, and report failures honestly.
- Commit with the issue number first: `NNN: <issue title>`. Don't edit `VERSION` — the pre-commit hook bumps it.
- Push straight to `main`. No branches, no pull requests. The post-commit hook redeploys locally in the background.

Finish by telling the user what changed, which steps were N/A and why, and the test result.

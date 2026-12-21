---
name: creating-and-implementing-issues
description: Take a feature request, bug or change from description to shipped in one go — file it as a new numbered issue in docs/issues/, then implement it through the full definition of done (requirements, journeys, UI design/mocks/design system when visible, detailed design, ATDD, npm test) and push to main. Use whenever the user asks for new work to be built and no issue exists yet — "add X", "build a feature that…", "fix this bug", "create an issue and implement it", "file and do", "make it so that…" — in this repo every software change needs an issue, so use this rather than coding directly.
---

# Creating and implementing an issue

Every software change in this repo is tracked by an issue in `docs/issues/` and delivered through `docs/definition-of-done.md`. This skill chains the two.

1. **Check for an existing issue first.** `grep -ril "<key words>" docs/issues` — if one already covers the work, skip to step 3 with that issue.
2. **Create the issue** by following the `creating-issues` skill (`.claude/skills/creating-issues/SKILL.md`): next number, template, meta line, links, README/epic entry. Size it: if it is more than ~3 days, create an epic plus slices and implement only the first slice unless the user asked for all of them.
3. **Implement it** by following the `implementing-issues` skill (`.claude/skills/implementing-issues/SKILL.md`): definition-of-done steps 1–8 in order, ATDD from a failing acceptance test, `npm test` green.
4. **Ship in one commit** containing the issue file and the work, message `NNN: <title>`, pushed straight to `main`. No branches, no PRs.

Don't stop between creating and implementing to ask for permission — the user asked for both. Do stop and ask if a requirement is genuinely ambiguous in a way that changes behaviour.

Report the issue number and path, a summary of the change, N/A steps with reasons, and the test result.

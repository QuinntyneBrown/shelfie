---
name: time-bound-requests
description: Do a task within a time limit, 60 seconds by default, such as "commit and make a PR in 60 seconds", "push this in 2 minutes" or "quick, ship it". Use whenever the user gives a time limit for a task, says "quick", "fast", "asap" or "in N seconds/minutes", or asks for a commit, push, PR or small change and seems short of time.
---

# Time-bound requests

The user has a deadline: the limit they gave, or 60 seconds if they gave none. Finishing the task in time matters more than polish, but never more than correctness or safety.

## How to work

1. **Plan in one breath.** Decide the fewest steps that finish the task. Don't explore, re-read files you already know, or narrate options.
2. **Batch.** Send independent tool calls in one message. Chain dependent shell commands in one call, such as `git add -A && git commit -s -m "..." && git push -u origin HEAD`.
3. **Use what the repository gives you.** If it has a ship or check script (in this repo, `./ci fast` before a push), use it instead of doing each step by hand.
4. **Run long steps in the background.** If a required step takes longer than the limit, such as the repo's verification (budget 120 s), start it in the background. Tell the user in one line that it is still running, and report when it finishes.
5. **Never cut a required step to meet the time.** Don't skip tests, hooks or verification, don't force-push, and don't merge unless told to. If the task can't be done right in time, say so in one line at the start and do what fits.

## Example: "commit and make a PR in 60 seconds"

- One call: branch if on `main`, stage, commit with a short message, and push.
- One call: open the PR (`gh pr create --fill`).
- Reply with the PR link and one line on anything left, such as "CI is running".

## The reply

Keep it short: what was done, with links, and what is still running or not done. Say how long it took only if it went over the limit.

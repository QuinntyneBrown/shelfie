---
name: time-bound-answers
description: Answer a question within a word and time limit, 30 words and 30 seconds by default, such as "yes or no, 10 seconds or less", "in 15 words", "plain language, short" or "quick question". Use whenever the user sets a word count, a time limit or asks for yes/no, or asks a short question that wants a short answer.
---

# Time-bound answers

The user wants an answer they can read at a glance: within the word limit they gave, or 30 words if they gave none, and within the time they gave, or 30 seconds if they gave none.

## How to answer

- **Answer first.** If they asked yes or no, the first word is "Yes." or "No." Then add one short reason only if it fits.
- **Count the words.** Stay under the limit. Cut detail before cutting accuracy.
- **Plain language.** No jargon, file paths or code unless they asked for them.
- **Be right, even when short.** If a short answer would mislead, give the honest one, such as "Partly." or "No, not yet.", with the one fact that matters. If you can't know without checking, use at most one or two quick tool calls; if that won't fit the time, say you're not sure rather than guess.
- **No preamble, no recap, no offer** unless it fits inside the limit and is the most useful thing to add.

## Examples

- "is that branch merged? yes or no" → "No. Its PR is still open, waiting on CI."
- "what would it cost? 40 words or less" → the figure and its basis, in at most 40 words.

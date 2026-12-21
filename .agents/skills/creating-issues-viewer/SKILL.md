---
name: creating-issues-viewer
description: Create (or rebuild) tools/issues-viewer, the zero-dependency local web app that indexes numbered Markdown issues in docs/issues/, shows status, type, journey, effort and checklist completion, and renders each issue with the docs it links to. Use whenever the user wants an issues viewer, an issue tracker in Markdown, a way to browse docs/issues, "npm run issues", or to set up file-based issue tracking in a repo (this one or a new one) instead of GitHub Issues, or when tools/issues-viewer is missing or broken.
---

# Creating the Issues Viewer

The viewer is three files that need only Node (no npm dependencies), so it can be dropped into any repository. The working copy is bundled in `assets/`; copy it rather than writing a new one, because the page, the API and the issue file format are designed together.

## Files

| Asset | Goes to | Role |
| --- | --- | --- |
| `assets/index.html` | `tools/issues-viewer/index.html` | single-page UI: list, filters (status, Hide epics), metrics, Markdown renderer |
| `assets/server.mjs` | `tools/issues-viewer/server.mjs` | standalone server on `127.0.0.1:4321` (`PORT` overrides) |
| `assets/issues-viewer-handler.mjs` | `tools/issues-viewer/issues-viewer-handler.mjs` | request handler: `GET /api/issues`, `GET /api/doc?path=`, static files, path containment |
| `assets/TEMPLATE.md` | `docs/issues/TEMPLATE.md` | issue template (only if missing) |

In Tutti itself the handler lives at `scripts/lib/issues-viewer-handler.mjs` because the loopback gateway (`scripts/lib/gateway.mjs`, `issues.<hostname>`) shares it. Keep that layout in Tutti; in other repos put the handler beside `server.mjs` (the bundled `server.mjs` already imports `./issues-viewer-handler.mjs`).

## Steps

1. Check what exists: `ls tools/issues-viewer docs/issues`. Don't overwrite a viewer that has local changes without diffing it against the assets and asking.
2. Copy the assets to the paths above. `server.mjs` resolves the repo root as two folders up, so it must sit in `tools/issues-viewer/`.
3. Add the script to `package.json`: `"issues": "node tools/issues-viewer/server.mjs"`.
4. Create `docs/issues/README.md` if missing, documenting the conventions below and how to browse (`npm run issues` → `http://127.0.0.1:4321`, or open `index.html` from disk and pick the repo folder).
5. In AGENTS.md (or CLAUDE.md) add an "Issue tracking" section: issues live in `docs/issues/`, created from `TEMPLATE.md`, browsed with `npm run issues`; don't use GitHub Issues.
6. Verify: start the server in the background, `curl -s 127.0.0.1:4321/api/issues | head -c 400` returns JSON with an `issues` array, then stop it. If Tutti has tests for the viewer (`grep -rl issues-viewer backend frontend scripts`), run `npm test`.
7. If the UI is restyled, follow the repo's design system (in Tutti: Magic Patterns "Tutti Peer Network Branding" tokens, BEM class names, no utility frameworks).

## Issue file conventions the viewer parses

- File name `NNN-short-slug.md`, numbered from `001` without gaps; never reuse a number. `TEMPLATE.md` and `README.md` are ignored.
- Title: first `# ` heading, `# NNN — Title`.
- Meta line: first line containing `**Status:**`, fields separated by `·`:
  `**Status:** Open · **Type:** Slice · **Journey:** J01 · **Effort:** 2 days`
  - Status: `Open` or `Completed` (`Done`, `Closed` also count as complete)
  - Type: `Slice` or `Epic` (epics are excluded from slice metrics)
  - Journey: a code from `docs/journeys.md`, or `n/a`
  - Effort: a number of days
- `- [ ]` / `- [x]` items are counted per issue. Relative links to `.md` files under `docs/` open in place.

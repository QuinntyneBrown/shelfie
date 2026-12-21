// Shared HTTP request handler for the Tutti Issues Viewer.
//
// The same handler serves two runtime modes:
//   - standalone: tools/issues-viewer/server.mjs mounts it against the repository
//     checkout on 127.0.0.1:4321 (addHsts: false);
//   - permanent host: scripts/lib/gateway.mjs mounts it against
//     <host-root>/data/issues-site for the issues.<hostname> virtual host
//     (addHsts: true).
//
// The site root (repository checkout or published issues site) has this layout:
//   tools/issues-viewer/index.html   viewer single-page application
//   docs/issues/*.md                 numbered issue records
//   docs/design-system/**/*.css      viewer styles
//   docs/**/*.md                     linked design documents
//   .deployed-at                     UTC ISO-8601 publish stamp (issues site only)

import { promises as fs, watch as fsWatch } from 'node:fs';
import path from 'node:path';

export const ISSUES_REL_DIR = 'docs/issues';
export const HEALTH_PATH = '/__tutti_host/health';

const HSTS_VALUE = 'max-age=31536000';
const TEMPLATE_FILE = 'TEMPLATE.md';
const README_FILE = 'README.md';

// ---------------------------------------------------------------------------
// Issue metadata parsing
// ---------------------------------------------------------------------------

/**
 * Parse one issue Markdown file into an IssueMeta record.
 *
 * Conventions (see docs/issues/README.md):
 *   - file name   NNN-slug.md            -> number "NNN"
 *   - title       first "# " heading     -> title (a leading "NNN —" is stripped)
 *   - meta line   first line holding "**Status:**", e.g.
 *       **Status:** Open · **Type:** Epic · **Journey:** J01 · **Effort:** 2 days
 *   - checklist   "- [ ]" / "- [x]" items
 *
 * Status is "overview" for README.md and files with no number, "completed" when
 * the meta line says Completed / Done / Closed, otherwise "open".
 *
 * @param {string} filename
 * @param {string} content
 */
export function parseIssueMeta(filename, content) {
  const text = String(content ?? '').replace(/\r\n?/g, '\n');
  const lines = text.split('\n');

  const numberMatch = /^(\d+)[-_ ]/.exec(filename);
  const number = numberMatch ? numberMatch[1] : null;
  const isReadme = filename.toLowerCase() === README_FILE.toLowerCase();

  let title = filename.replace(/\.md$/i, '');
  let inFence = false;
  let metaLine = '';
  let checkedCount = 0;
  let uncheckedCount = 0;
  let titleFound = false;

  for (const line of lines) {
    if (/^\s*(```|~~~)/.test(line)) {
      inFence = !inFence;
      continue;
    }
    if (inFence) continue;
    if (!titleFound) {
      const h = /^#\s+(.+?)\s*#*\s*$/.exec(line);
      if (h) {
        title = h[1];
        titleFound = true;
        continue;
      }
    }
    if (!metaLine && /\*\*Status:\*\*/i.test(line)) {
      metaLine = line.replace(/^\s*>\s?/, '').trim();
    }
    const cb = /^\s*(?:[-*+]|\d+\.)\s+\[([ xX])\]\s/.exec(line);
    if (cb) {
      if (cb[1] === ' ') uncheckedCount += 1;
      else checkedCount += 1;
    }
  }

  if (number) {
    title = title.replace(new RegExp(`^0*${Number(number)}\\s*[—–:.-]\\s*`), '');
  }

  const field = (name) => {
    const m = new RegExp(`\\*\\*${name}:\\*\\*\\s*([^·|*]+)`, 'i').exec(metaLine);
    return m ? m[1].trim() : null;
  };

  const statusText = (field('Status') || '').toLowerCase();
  const typeText = (field('Type') || '').toLowerCase();
  const journeyText = field('Journey');
  const effortText = field('Effort');

  let status;
  if (isReadme || !number) status = 'overview';
  else if (/^(completed?|done|closed)\b/.test(statusText)) status = 'completed';
  else status = 'open';

  const isTracking =
    !isReadme &&
    (/\b(epic|tracking)\b/.test(typeText) || /^\s*epic\b/i.test(title));

  let effortDays = null;
  if (effortText) {
    const e = /(\d+(?:\.\d+)?)/.exec(effortText);
    if (e) effortDays = Number(e[1]);
  }

  let journey = null;
  if (journeyText && !/^(n\/?a|none|-+)$/i.test(journeyText)) journey = journeyText;

  return {
    filename,
    number,
    title,
    status,
    isTracking,
    isReadme,
    effortDays,
    journey,
    checkedCount,
    uncheckedCount,
    totalChecks: checkedCount + uncheckedCount,
    metaLine,
    content: text,
  };
}

function compareIssues(a, b) {
  // README first, then numbered issues ascending, then everything else by name.
  if (a.isReadme !== b.isReadme) return a.isReadme ? -1 : 1;
  if (a.number && b.number) return Number(a.number) - Number(b.number) || a.filename.localeCompare(b.filename);
  if (a.number) return -1;
  if (b.number) return 1;
  return a.filename.localeCompare(b.filename);
}

/** List and parse every issue in <rootDir>/docs/issues (TEMPLATE.md excluded). */
export async function listIssues(rootDir) {
  const issuesDir = path.join(rootDir, ISSUES_REL_DIR);
  let entries;
  try {
    entries = await fs.readdir(issuesDir, { withFileTypes: true });
  } catch (err) {
    if (err.code === 'ENOENT') return [];
    throw err;
  }
  const files = entries
    .filter((e) => e.isFile() && /\.md$/i.test(e.name) && e.name !== TEMPLATE_FILE)
    .map((e) => e.name);
  const issues = await Promise.all(
    files.map(async (name) => parseIssueMeta(name, await fs.readFile(path.join(issuesDir, name), 'utf8'))),
  );
  return issues.sort(compareIssues);
}

/** Read <rootDir>/.deployed-at, or null when absent or empty. */
export async function readDeployedAt(rootDir) {
  try {
    const value = (await fs.readFile(path.join(rootDir, '.deployed-at'), 'utf8')).trim();
    return value || null;
  } catch (err) {
    if (err.code === 'ENOENT') return null;
    throw err;
  }
}

// ---------------------------------------------------------------------------
// Path containment
// ---------------------------------------------------------------------------

/**
 * Resolve `relPath` against `fromDir` (default `baseDir`), following symbolic
 * links, and return the canonical absolute path only when it stays inside
 * `baseDir`. Returns null for
 * traversal, absolute paths, NUL bytes, or a missing file.
 */
export async function resolveContained(baseDir, relPath, fromDir = baseDir) {
  if (typeof relPath !== 'string' || relPath === '' || relPath.includes('\0')) return null;
  if (path.isAbsolute(relPath) || /^[a-zA-Z]:/.test(relPath) || relPath.includes('\\')) return null;
  const lexical = path.resolve(fromDir, relPath);
  let realBase;
  let realTarget;
  try {
    realBase = await fs.realpath(baseDir);
    realTarget = await fs.realpath(lexical);
  } catch {
    return null;
  }
  if (realTarget !== realBase && !realTarget.startsWith(realBase + path.sep)) return null;
  try {
    const stat = await fs.stat(realTarget);
    if (!stat.isFile()) return null;
  } catch {
    return null;
  }
  return realTarget;
}

// ---------------------------------------------------------------------------
// Handler
// ---------------------------------------------------------------------------

/**
 * Create a request handler that serves the Issues Viewer from `siteRoot`.
 * The returned function has the signature (req, res, opts?) => Promise<void>,
 * where opts.addHsts adds a Strict-Transport-Security header.
 *
 * @param {string} siteRoot repository checkout or published issues site
 * @param {{ addHsts?: boolean }} [defaults]
 */
export function createIssuesViewerHandler(siteRoot, defaults = {}) {
  const rootDir = path.resolve(siteRoot);
  const viewerDir = path.join(rootDir, 'tools', 'issues-viewer');
  const docsDir = path.join(rootDir, 'docs');
  const issuesDir = path.join(rootDir, ISSUES_REL_DIR);
  const designSystemDir = path.join(docsDir, 'design-system');
  const live = createLiveChanges(docsDir, issuesDir);

  const handleIssuesViewerRequest = async function handleIssuesViewerRequest(req, res, opts = {}) {
    const addHsts = opts.addHsts ?? defaults.addHsts ?? false;
    const isHead = req.method === 'HEAD';

    const send = (status, type, body, extra = {}) => {
      const buf = Buffer.isBuffer(body) ? body : Buffer.from(String(body), 'utf8');
      const headers = {
        'Content-Type': type,
        'Content-Length': buf.length,
        'Cache-Control': 'private, no-store',
        'X-Content-Type-Options': 'nosniff',
        'Referrer-Policy': 'no-referrer',
        ...extra,
      };
      if (addHsts) headers['Strict-Transport-Security'] = HSTS_VALUE;
      res.writeHead(status, headers);
      res.end(isHead ? undefined : buf);
    };
    const sendJson = (status, value, extra) =>
      send(status, 'application/json; charset=utf-8', JSON.stringify(value), extra);
    const sendError = (status, message, extra) => sendJson(status, { error: message }, extra);

    try {
      if (req.method !== 'GET' && req.method !== 'HEAD') {
        sendError(405, 'Method Not Allowed', { Allow: 'GET, HEAD' });
        return;
      }

      let url;
      try {
        url = new URL(req.url || '/', 'http://issues.invalid');
      } catch {
        sendError(400, 'Bad Request');
        return;
      }
      let pathname;
      try {
        pathname = decodeURIComponent(url.pathname);
      } catch {
        sendError(400, 'Bad Request');
        return;
      }

      if (pathname === HEALTH_PATH) {
        sendJson(200, { status: 'ok', service: 'issues-viewer' });
        return;
      }

      if (pathname === '/' || pathname === '/index.html') {
        const file = path.join(viewerDir, 'index.html');
        let html;
        try {
          html = await fs.readFile(file);
        } catch (err) {
          if (err.code === 'ENOENT') {
            sendError(404, 'Not Found');
            return;
          }
          throw err;
        }
        send(200, 'text/html; charset=utf-8', html);
        return;
      }

      if (pathname === '/api/issues') {
        const [issues, deployedAt] = await Promise.all([listIssues(rootDir), readDeployedAt(rootDir)]);
        sendJson(200, { issuesDir: path.relative(rootDir, issuesDir).split(path.sep).join('/') || ISSUES_REL_DIR, deployedAt, issues });
        return;
      }

      if (pathname === '/api/events') {
        const headers = {
          'Content-Type': 'text/event-stream; charset=utf-8',
          'Cache-Control': 'private, no-store',
          Connection: 'keep-alive',
          'X-Content-Type-Options': 'nosniff',
          'Referrer-Policy': 'no-referrer',
        };
        if (addHsts) headers['Strict-Transport-Security'] = HSTS_VALUE;
        res.writeHead(200, headers);
        if (isHead) {
          res.end();
          return;
        }
        live.subscribe(req, res);
        return;
      }

      if (pathname === '/api/doc') {
        const rel = url.searchParams.get('path');
        if (!rel || !/\.md$/i.test(rel)) {
          sendError(400, 'Bad Request: path must name a .md file inside docs/');
          return;
        }
        // "docs/specs/L2.md" is relative to the site root; any other relative
        // path (e.g. "../specs/L2.md" as written in an issue) is relative to
        // docs/issues/. Either way the result must stay inside docs/.
        const fromRoot = /^docs\//.test(rel);
        const file = await resolveContained(docsDir, fromRoot ? rel.slice('docs/'.length) : rel, fromRoot ? docsDir : issuesDir);
        if (!file) {
          sendError(400, 'Bad Request: path must name a .md file inside docs/');
          return;
        }
        const content = await fs.readFile(file, 'utf8');
        // `file` is a real path, so relate it to the real root: on macOS a
        // checkout under /var is really under /private/var.
        const realRoot = await fs.realpath(rootDir);
        sendJson(200, { path: path.relative(realRoot, file).split(path.sep).join('/'), content });
        return;
      }

      if (pathname.startsWith('/docs/design-system/')) {
        const rel = pathname.slice('/docs/design-system/'.length);
        if (!/\.css$/i.test(rel)) {
          sendError(404, 'Not Found');
          return;
        }
        const file = await resolveContained(designSystemDir, rel);
        if (!file) {
          sendError(404, 'Not Found');
          return;
        }
        send(200, 'text/css; charset=utf-8', await fs.readFile(file));
        return;
      }

      sendError(404, 'Not Found');
    } catch (err) {
      if (!res.headersSent) sendError(500, 'Internal Server Error');
      else res.destroy(err);
    }
  };
  handleIssuesViewerRequest.close = () => live.close();
  return handleIssuesViewerRequest;
}

// ---------------------------------------------------------------------------
// Live changes (Server-Sent Events on /api/events)
// ---------------------------------------------------------------------------

const CHANGE_DEBOUNCE_MS = 150;
const HEARTBEAT_MS = 25000;

/**
 * Watch docs/ (recursively where the platform allows, else docs/issues/) while
 * at least one client is subscribed, and send each client an "event: change"
 * after a burst of file changes settles. Each client first gets "event: ready".
 */
function createLiveChanges(docsDir, issuesDir) {
  const clients = new Set();
  let watcher = null;
  let heartbeat = null;
  let debounce = null;

  const broadcast = (text) => {
    for (const res of clients) res.write(text);
  };

  const onChange = () => {
    clearTimeout(debounce);
    debounce = setTimeout(() => broadcast(`event: change\ndata: ${Date.now()}\n\n`), CHANGE_DEBOUNCE_MS);
  };

  const start = () => {
    if (watcher) return;
    try {
      watcher = fsWatch(docsDir, { recursive: true }, onChange);
    } catch {
      try {
        watcher = fsWatch(issuesDir, onChange);
      } catch {
        watcher = null;
      }
    }
    watcher?.on('error', () => {});
    heartbeat = setInterval(() => broadcast(': ping\n\n'), HEARTBEAT_MS);
    heartbeat.unref?.();
  };

  const stop = () => {
    watcher?.close();
    watcher = null;
    clearInterval(heartbeat);
    clearTimeout(debounce);
    heartbeat = null;
  };

  return {
    subscribe(req, res) {
      clients.add(res);
      start();
      res.write('retry: 2000\nevent: ready\ndata: {}\n\n');
      const drop = () => {
        clients.delete(res);
        if (!clients.size) stop();
      };
      req.on('close', drop);
      res.on('close', drop);
    },
    close() {
      for (const res of clients) res.end();
      clients.clear();
      stop();
    },
  };
}

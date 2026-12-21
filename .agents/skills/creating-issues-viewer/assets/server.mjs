#!/usr/bin/env node
// Standalone Issues Viewer server: serves the repository checkout directly.
//
//   node tools/issues-viewer/server.mjs        -> http://127.0.0.1:4321
//   PORT=5000 node tools/issues-viewer/server.mjs
//
// It mounts the same handler the loopback gateway uses for issues.<hostname>,
// without HSTS because it speaks plain HTTP.

import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createIssuesViewerHandler } from './issues-viewer-handler.mjs';

const HOST = '127.0.0.1';
const DEFAULT_PORT = 4321;

export const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');

/** Create (but do not start) the standalone server. */
export function createServer(root = repoRoot) {
  const handler = createIssuesViewerHandler(root);
  return http.createServer((req, res) => {
    handler(req, res, { addHsts: false });
  });
}

function parsePort(value) {
  if (value === undefined || value === '') return DEFAULT_PORT;
  const port = Number(value);
  if (!Number.isInteger(port) || port < 0 || port > 65535) {
    throw new Error(`Invalid PORT: ${value}`);
  }
  return port;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const port = parsePort(process.env.PORT);
  const server = createServer();
  server.listen(port, HOST, () => {
    const { port: bound } = server.address();
    console.log(`Issues Viewer: http://${HOST}:${bound}/ (serving ${repoRoot})`);
  });
  for (const signal of ['SIGINT', 'SIGTERM']) {
    process.on(signal, () => server.close(() => process.exit(0)));
  }
}

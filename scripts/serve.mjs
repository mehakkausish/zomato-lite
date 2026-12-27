#!/usr/bin/env node
/**
 * Local preview server for Zomato Lite.
 * Serves dist/ static files with SPA fallback and mounts the exact same API
 * router used by the Vercel serverless function (api/[...path].js).
 *
 *   npm run dev      build + serve on http://127.0.0.1:4173
 *   npm run preview  serve existing dist/
 */
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { handleApiRequest } from '../lib/api.js';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const publicDir = path.join(rootDir, 'dist');
const port = Number(process.env.PORT || 4173);
const host = process.env.HOST || '127.0.0.1';

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.txt': 'text/plain; charset=utf-8',
};

function sendText(res, status, text, extra = {}) {
  res.writeHead(status, {
    'Content-Type': 'text/plain; charset=utf-8',
    'Cache-Control': 'no-store',
    ...extra,
  });
  res.end(text);
}

if (!fs.existsSync(path.join(publicDir, 'index.html'))) {
  console.error('dist/index.html not found. Run "npm run build" first.');
  process.exit(1);
}

const server = http.createServer(async (req, res) => {
  let url;
  try {
    url = new URL(req.url, 'http://localhost');
  } catch {
    sendText(res, 400, 'Bad Request');
    return;
  }

  const pathname = url.pathname;

  // API routes → shared router (same code path as Vercel).
  if (pathname === '/api' || pathname.startsWith('/api/')) {
    try {
      await handleApiRequest(req, res);
    } catch (error) {
      console.error('Unhandled API error:', error);
      if (!res.headersSent) sendText(res, 500, 'Internal Server Error');
      else res.end();
    }
    return;
  }

  if (req.method !== 'GET' && req.method !== 'HEAD') {
    sendText(res, 405, 'Method Not Allowed', { Allow: 'GET, HEAD' });
    return;
  }

  let decoded;
  try {
    decoded = decodeURIComponent(pathname);
  } catch {
    sendText(res, 400, 'Bad Request');
    return;
  }

  // Candidate static file inside dist/.
  const relative = decoded.replace(/^\/+/, '');
  let filePath = path.resolve(publicDir, relative);
  if (filePath !== publicDir && !filePath.startsWith(publicDir + path.sep)) {
    sendText(res, 403, 'Forbidden');
    return;
  }

  let stat = null;
  try {
    stat = fs.statSync(filePath);
    if (stat.isDirectory()) {
      filePath = path.join(filePath, 'index.html');
      stat = fs.statSync(filePath);
    }
  } catch {
    stat = null;
  }

  // SPA fallback: extension-less paths render index.html.
  if (!stat) {
    if (path.extname(decoded)) {
      sendText(res, 404, 'Not Found');
      return;
    }
    filePath = path.join(publicDir, 'index.html');
    stat = fs.statSync(filePath);
  }

  const ext = path.extname(filePath).toLowerCase();
  const body = fs.readFileSync(filePath);
  const headers = {
    'Content-Type': MIME[ext] || 'application/octet-stream',
    'Content-Length': body.length,
    'Cache-Control': ext === '.html' ? 'no-store' : 'no-cache',
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
  };
  res.writeHead(200, headers);
  res.end(req.method === 'HEAD' ? undefined : body);
});

server.listen(port, host, () => {
  console.log(`Zomato Lite running at http://${host}:${port}`);
  console.log(`  Restaurant  → http://${host}:${port}/restaurant/1`);
  console.log(`  Reviews     → http://${host}:${port}/restaurant/1/reviews`);
  console.log(`  Write       → http://${host}:${port}/restaurant/1/reviews/new`);
});

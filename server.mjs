import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';
import { executeRun, showTrace, RUNS_DIR } from './lib/runner.mjs';
import { handleApi } from './lib/demo-api.mjs';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC = path.join(ROOT, 'public');
const PORT = Number(process.env.PORT || 4173);

const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml',
  '.webm': 'video/webm', '.zip': 'application/zip', '.txt': 'text/plain; charset=utf-8', '.ico': 'image/x-icon',
};

// This server executes code on your machine, so only answer requests aimed at localhost.
function hostOk(req) {
  const host = (req.headers.host || '').split(':')[0];
  return host === 'localhost' || host === '127.0.0.1';
}
function originOk(req) {
  const o = req.headers.origin;
  if (!o) return true;
  try { const u = new URL(o); return u.hostname === 'localhost' || u.hostname === '127.0.0.1'; } catch { return false; }
}

function serveFile(res, file, extraHeaders = {}) {
  fs.stat(file, (err, st) => {
    if (err || !st.isFile()) { res.writeHead(404, { 'Content-Type': 'text/plain' }); return res.end('Not found'); }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream', 'Cache-Control': 'no-store', ...extraHeaders });
    fs.createReadStream(file).pipe(res);
  });
}

function within(base, target) {
  const rel = path.relative(base, target);
  return rel && !rel.startsWith('..') && !path.isAbsolute(rel);
}

async function readJson(req) {
  const chunks = [];
  for await (const c of req) chunks.push(c);
  return JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}');
}

const server = http.createServer(async (req, res) => {
  try {
    if (!hostOk(req)) { res.writeHead(403); return res.end('Forbidden'); }
    const url = new URL(req.url, `http://localhost:${PORT}`);
    const p = decodeURIComponent(url.pathname);

    if (p === '/runner/health') {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      return res.end(JSON.stringify({ ok: true, port: PORT, platform: process.platform }));
    }

    if (p === '/runner/run' && req.method === 'POST') {
      if (!originOk(req) || req.headers['x-stagecraft'] !== '1') { res.writeHead(403); return res.end('Forbidden'); }
      const body = await readJson(req);
      if (!['ts', 'py'].includes(body.lang) || typeof body.code !== 'string' || body.code.length > 60_000) {
        res.writeHead(400); return res.end('Bad request');
      }
      res.writeHead(200, { 'Content-Type': 'application/x-ndjson; charset=utf-8', 'Cache-Control': 'no-store', 'X-Accel-Buffering': 'no' });
      const ac = new AbortController();
      res.on('close', () => ac.abort());
      const emit = (ev) => { if (!res.writableEnded) res.write(JSON.stringify(ev) + '\n'); };
      await executeRun({
        lang: body.lang, code: body.code, extraFiles: body.extraFiles || {},
        headed: !!body.headed, slowMo: Math.min(Number(body.slowMo) || 0, 3000), port: PORT, emit, signal: ac.signal,
      });
      return res.end();
    }

    if (p === '/runner/show-trace' && req.method === 'POST') {
      if (!originOk(req) || req.headers['x-stagecraft'] !== '1') { res.writeHead(403); return res.end('Forbidden'); }
      const { url: u } = await readJson(req);
      const rel = decodeURIComponent(String(u || '')).replace(/^\/runs\//, '');
      const target = path.join(RUNS_DIR, rel);
      if (!within(RUNS_DIR, target) || !target.endsWith('.zip') || !fs.existsSync(target)) { res.writeHead(400); return res.end('Bad trace'); }
      showTrace(target);
      res.writeHead(200, { 'Content-Type': 'application/json' });
      return res.end('{"ok":true}');
    }

    if (p.startsWith('/api/')) return await handleApi(req, res, url);

    if (p.startsWith('/runs/')) {
      const target = path.join(RUNS_DIR, p.slice(6));
      if (!within(RUNS_DIR, target)) { res.writeHead(403); return res.end(); }
      return serveFile(res, target);
    }

    if (p === '/demo/files/program.txt') {
      return serveFile(res, path.join(PUBLIC, 'demo', 'files', 'program.txt'), { 'Content-Disposition': 'attachment; filename="program.txt"' });
    }

    let target = path.join(PUBLIC, p);
    if (path.resolve(target) !== PUBLIC && !within(PUBLIC, target)) { res.writeHead(403); return res.end(); }
    if (p.endsWith('/')) target = path.join(target, 'index.html');
    return serveFile(res, target);
  } catch (e) {
    if (!res.headersSent) res.writeHead(500, { 'Content-Type': 'text/plain' });
    res.end(`Server error: ${e.message}`);
  }
});

server.on('error', async (err) => {
  if (err.code !== 'EADDRINUSE') throw err;
  let ours = false;
  try { ours = (await (await fetch(`http://localhost:${PORT}/runner/health`)).json()).ok === true; } catch {}
  console.log(ours
    ? `\n  Stagecraft is already running on port ${PORT}. Just open http://localhost:${PORT}\n  (to restart it, stop the other process first, or run with PORT=4180 npm start)\n`
    : `\n  Port ${PORT} is used by another program. Try a different port:  PORT=4180 npm start   (PowerShell: $env:PORT=4180; npm start)\n`);
  process.exit(ours ? 0 : 1);
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`\n  Stagecraft is on stage:  http://localhost:${PORT}\n  Practice site:           http://localhost:${PORT}/demo/\n`);
  if (process.argv.includes('--open')) {
    const cmd = process.platform === 'win32' ? ['cmd', ['/c', 'start', '', `http://localhost:${PORT}`]] : [process.platform === 'darwin' ? 'open' : 'xdg-open', [`http://localhost:${PORT}`]];
    spawn(cmd[0], cmd[1], { stdio: 'ignore', detached: true }).unref();
  }
});

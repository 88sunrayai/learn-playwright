import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import crypto from 'node:crypto';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const RUNS_DIR = path.join(ROOT, '.runs');
const PY = process.platform === 'win32'
  ? path.join(ROOT, '.venv', 'Scripts', 'python.exe')
  : path.join(ROOT, '.venv', 'bin', 'python');
const PW_CLI = path.join(ROOT, 'node_modules', '@playwright', 'test', 'cli.js');
const TSX_LOADER = 'tsx';

const TIMEOUT_MS = 90_000;
const MAX_LOG = 200_000;

export function detectKind(lang, code) {
  if (lang === 'ts') return /@playwright\/test|^\s*test(\.describe)?\(/m.test(code) ? 'test' : 'script';
  return /^\s*(async\s+)?def\s+test_/m.test(code) ? 'test' : 'script';
}

function defaultConfig(baseURL) {
  return `import { defineConfig } from '@playwright/test';
export default defineConfig({
  testDir: '.',
  testMatch: /.*\\.spec\\.ts$/,
  timeout: 30_000,
  fullyParallel: false,
  reporter: [['list']],
  outputDir: 'test-results',
  use: {
    baseURL: '${baseURL}',
    screenshot: 'on',
    trace: 'on',
    launchOptions: { slowMo: Number(process.env.PW_SLOWMO || 0) },
  },
});
`;
}

function safeName(name) {
  const n = path.normalize(name).replace(/^(\.\.[\\/])+/, '');
  if (path.isAbsolute(n) || n.startsWith('..')) throw new Error('bad file name');
  return n;
}

function walk(dir, base = dir, depth = 0, out = []) {
  if (depth > 4 || !fs.existsSync(dir)) return out;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (e.name === '__pycache__' || e.name === 'node_modules') continue;
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, base, depth + 1, out);
    else out.push(path.relative(base, p).replaceAll('\\', '/'));
  }
  return out;
}

function killTree(child) {
  if (!child || child.killed || child.exitCode !== null) return;
  if (process.platform === 'win32') spawn('taskkill', ['/pid', String(child.pid), '/T', '/F'], { stdio: 'ignore' });
  else child.kill('SIGKILL');
}

export function pruneRuns(keep = 30) {
  if (!fs.existsSync(RUNS_DIR)) return;
  const dirs = [];
  for (const n of fs.readdirSync(RUNS_DIR)) {
    try { dirs.push({ n, t: fs.statSync(path.join(RUNS_DIR, n)).mtimeMs }); } catch {}
  }
  dirs.sort((a, b) => b.t - a.t);
  const stale = Date.now() - 15 * 60_000; // never touch runs that may still be in flight
  for (const d of dirs.slice(keep)) {
    if (d.t > stale) continue;
    try { fs.rmSync(path.join(RUNS_DIR, d.n), { recursive: true, force: true }); } catch {}
  }
}

/**
 * Execute a snippet. `emit(event)` receives {t:'start'|'out'|'err'|'file'|'end', ...}.
 * Returns a promise resolving to the end event. `signal` aborts the run.
 */
export async function executeRun({ lang, code, extraFiles = {}, headed = false, slowMo = 0, port, emit, signal }) {
  const id = `${Date.now().toString(36)}-${crypto.randomBytes(3).toString('hex')}`;
  const dir = path.join(RUNS_DIR, id);
  fs.mkdirSync(dir, { recursive: true });
  const origin = `http://localhost:${port}`;
  const fix = (s) => s.replaceAll('http://localhost:4173', origin);
  const kind = detectKind(lang, code);

  const mainName = lang === 'ts' ? (kind === 'test' ? 'main.spec.ts' : 'main.mts') : (kind === 'test' ? 'test_main.py' : 'main.py');
  fs.writeFileSync(path.join(dir, mainName), fix(code));
  for (const [name, content] of Object.entries(extraFiles)) {
    const target = path.join(dir, safeName(name));
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, fix(content));
  }
  if (lang === 'ts' && kind === 'test' && !fs.existsSync(path.join(dir, 'playwright.config.ts'))) {
    fs.writeFileSync(path.join(dir, 'playwright.config.ts'), defaultConfig(origin));
  }

  let cmd;
  let args;
  const env = {
    ...process.env,
    PW_HEADED: headed ? '1' : '0',
    PW_SLOWMO: String(slowMo || 0),
    FORCE_COLOR: '0',
    PYTHONUTF8: '1',
    PYTHONIOENCODING: 'utf-8',
    PYTHONDONTWRITEBYTECODE: '1',
    DEMO_URL: origin,
  };
  delete env.CI;
  delete env.NO_COLOR;

  if (lang === 'ts' && kind === 'script') {
    cmd = process.execPath;
    args = ['--import', TSX_LOADER, '--import', pathToFileURL(path.join(ROOT, 'harness', 'preload.mjs')).href, mainName];
  } else if (lang === 'ts') {
    cmd = process.execPath;
    args = [PW_CLI, 'test', '--config', 'playwright.config.ts', '--trace', 'on'];
    if (!Object.keys(extraFiles).includes('playwright.config.ts')) args.push('--reporter', 'list');
    if (headed) args.push('--headed');
  } else if (kind === 'script') {
    cmd = PY;
    args = [path.join(ROOT, 'harness', 'run.py'), mainName];
  } else {
    cmd = PY;
    args = ['-m', 'pytest', mainName, '-q', '-p', 'no:cacheprovider', '-p', 'no:warnings', '--browser', 'chromium', '--base-url', origin,
      '--screenshot', 'on', '--tracing', 'on', '--output', 'test-results', '--color', 'no'];
    if (headed) args.push('--headed');
    if (slowMo) args.push('--slowmo', String(slowMo));
  }

  const started = Date.now();
  emit({ t: 'start', id, kind, lang, cmd: `${lang === 'ts' ? (kind === 'test' ? 'npx playwright test' : 'npx tsx main.mts') : (kind === 'test' ? 'pytest' : 'python main.py')}` });

  let logSize = 0;
  const child = spawn(cmd, args, { cwd: dir, env, windowsHide: !headed });
  const timer = setTimeout(() => { emit({ t: 'err', s: `\n[stage] stopped after ${TIMEOUT_MS / 1000}s timeout\n` }); killTree(child); }, TIMEOUT_MS);
  const onAbort = () => killTree(child);
  signal?.addEventListener('abort', onAbort);

  const pipe = (stream, t) => stream.on('data', (b) => {
    logSize += b.length;
    if (logSize <= MAX_LOG) emit({ t, s: b.toString('utf8') });
  });
  pipe(child.stdout, 'out');
  pipe(child.stderr, 'err');

  const code_ = await new Promise((resolve) => {
    child.on('error', (e) => { emit({ t: 'err', s: `[stage] failed to start: ${e.message}\n` }); resolve(-1); });
    child.on('close', (c) => resolve(c ?? -1));
  });
  clearTimeout(timer);
  signal?.removeEventListener('abort', onAbort);

  const skip = new Set([mainName, 'playwright.config.ts', ...Object.keys(extraFiles).map((n) => safeName(n).replaceAll('\\', '/'))]);
  const files = walk(dir).filter((f) => !skip.has(f) && /\.(png|webm|zip)$/.test(f));
  files.sort((a, b) => a.localeCompare(b));
  for (const f of files) {
    const ext = f.split('.').pop();
    emit({ t: 'file', name: f.split('/').pop(), url: `/runs/${id}/${f}`, kind: ext === 'png' ? 'image' : ext === 'zip' ? 'trace' : 'video', path: path.join(dir, f) });
  }
  const end = { t: 'end', code: code_, ms: Date.now() - started, ok: code_ === 0 };
  emit(end);
  pruneRuns();
  return end;
}

export function showTrace(tracePath) {
  const child = spawn(process.execPath, [PW_CLI, 'show-trace', tracePath], { cwd: ROOT, detached: true, stdio: 'ignore' });
  child.unref();
}

// Usage: node scripts/verify.mjs [lessonId ...] [--lint-only] [--lang=ts|py]
// Loads every content file, lints the structure, then runs each runnable snippet through the real runner.
// Server must be running (npm start) because snippets hit the practice site.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import { executeRun } from '../lib/runner.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PUB = path.join(ROOT, 'public');
const args = process.argv.slice(2);
const lintOnly = args.includes('--lint-only');
const onlyLang = (args.find((a) => a.startsWith('--lang=')) || '').slice(7);
const only = args.filter((a) => !a.startsWith('--'));
const PORT = Number(process.env.PORT || 4173);

const win = { Stagecraft: { levels: [], lessons: [], pages: {} } };
win.window = win;
vm.createContext(win);
const load = (f) => vm.runInContext(fs.readFileSync(path.join(PUB, f), 'utf8'), win, { filename: f });
load('diagrams.js');
// app.js registers SC.lesson / SC.page; reproduce just those two for loading content.
win.Stagecraft.page = (id, def) => { win.Stagecraft.pages[id] = def; };
win.Stagecraft.lesson = (def) => { win.Stagecraft.lessons.push(def); };
const html = fs.readFileSync(path.join(PUB, 'index.html'), 'utf8');
const contentFiles = [...html.matchAll(/src="(content\/[^"]+)"/g)].map((m) => m[1]);
for (const f of contentFiles) {
  if (!fs.existsSync(path.join(PUB, f))) { console.log(`(skip missing ${f})`); continue; }
  try { load(f); } catch (e) { console.log(`LOAD ERROR in ${f}: ${e.message}`); process.exitCode = 1; }
}

const SC = win.Stagecraft;
const levelIds = new Set(SC.levels.map((l) => l.id));
let problems = 0;
const bad = (m) => { problems++; console.log(`  LINT  ${m}`); };
const ids = new Set();

const items = [...SC.lessons.map((l) => ({ kind: 'lesson', def: l })), ...Object.entries(SC.pages).map(([id, p]) => ({ kind: 'page', def: { ...p, id } }))];
for (const { kind, def } of items) {
  const where = `${kind}:${def.id}`;
  if (ids.has(where)) bad(`${where} duplicated`); ids.add(where);
  if (kind === 'lesson') {
    if (!levelIds.has(def.level)) bad(`${where} unknown level ${def.level}`);
    for (const k of ['title', 'summary']) if (!def[k]) bad(`${where} missing ${k}`);
    if (!def.minutes) bad(`${where} missing minutes`);
  }
  (def.blocks || []).forEach((b, i) => {
    const w = `${where} block#${i + 1}(${b.type})`;
    if (!['p', 'h', 'list', 'callout', 'table', 'cards', 'diagram', 'cmd', 'code', 'exercise', 'quiz'].includes(b.type)) bad(`${w} unknown type`);
    if ((b.type === 'code' || b.type === 'exercise') && !b.ts && !b.py) bad(`${w} has neither ts nor py`);
    if ((b.type === 'code' || b.type === 'exercise') && (!b.ts || !b.py) && !(b.missing && b.missing[b.ts ? 'py' : 'ts'])) bad(`${w} only one language and no "missing" explanation`);
    if (b.type === 'quiz' && !(b.answer >= 0 && b.answer < (b.options || []).length)) bad(`${w} bad quiz answer`);
    if (b.type === 'diagram' && !b.html && !(win.DIAGRAMS || {})[b.id]) bad(`${w} diagram has no html/id`);
  });
}
const runnables = [];
for (const { kind, def } of items) {
  if (only.length && !only.includes(def.id)) continue;
  (def.blocks || []).forEach((b, i) => {
    if (!(b.run || b.type === 'exercise') || b.skipVerify) return;
    for (const lang of ['ts', 'py']) {
      if (onlyLang && onlyLang !== lang) continue;
      if (b[lang]) runnables.push({ id: def.id, i: i + 1, lang, b });
    }
  });
}
console.log(`\n${SC.lessons.length} lessons, ${Object.keys(SC.pages).length} pages, ${runnables.length} runnable snippets, ${problems} lint problem(s)`);
if (lintOnly) process.exit(problems ? 1 : 0);

let failed = 0;
for (const r of runnables) {
  const out = [];
  const end = await executeRun({
    lang: r.lang, code: r.b[r.lang], extraFiles: (r.b.extra && r.b.extra[r.lang]) || {}, port: PORT,
    emit: (e) => { if (e.t === 'out' || e.t === 'err') out.push(e.s); },
  });
  const expected = r.b.expectFail ? !end.ok : end.ok;
  console.log(`${expected ? 'ok  ' : 'FAIL'} ${r.id} #${r.i} [${r.lang}] ${(end.ms / 1000).toFixed(1)}s${r.b.expectFail ? ' (expected to fail)' : ''}`);
  if (!expected) { failed++; console.log(out.join('').split('\n').slice(-25).join('\n').replace(/^/gm, '      ')); }
}
console.log(`\n${runnables.length - failed}/${runnables.length} snippets behaved as documented`);
process.exit(failed || problems ? 1 : 0);

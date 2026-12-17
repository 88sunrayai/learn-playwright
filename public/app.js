/* Stagecraft app: router, lesson renderer, live runner UI ---------------------------------- */
(() => {
  const SC = (window.Stagecraft = window.Stagecraft || { levels: [], lessons: [], pages: {} });
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const store = {
    get(k, d) { try { const v = localStorage.getItem('sc.' + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
    set(k, v) { try { localStorage.setItem('sc.' + k, JSON.stringify(v)); } catch {} },
  };
  const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const strip = (h) => String(h ?? '').replace(/<[^>]+>/g, ' ').replace(/&[a-z]+;/g, ' ').replace(/\s+/g, ' ').trim();
  const slug = (s) => strip(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

  SC.page = (id, def) => { SC.pages[id] = def; };
  SC.lesson = (def) => { SC.lessons.push(def); };

  const state = {
    lang: store.get('lang', 'ts'),
    theme: store.get('theme', 'system'),
    done: new Set(store.get('done', [])),
    headed: store.get('headed', false),
    slow: store.get('slow', 0),
    runner: null,
  };
  const blocks = new Map(); // id -> block state
  let lessonOrder = [];

  /* ---------- curriculum ---------- */
  function prepare() {
    SC.levels.sort((a, b) => a.n - b.n);
    const byLevel = (l) => SC.levels.findIndex((x) => x.id === l.level);
    lessonOrder = SC.lessons
      .map((l, i) => ({ l, i }))
      .sort((a, b) => byLevel(a.l) - byLevel(b.l) || (a.l.order ?? 99) - (b.l.order ?? 99) || a.i - b.i)
      .map((x) => x.l);
    lessonOrder.forEach((l, i) => { l.n = i + 1; });
    SC.levels.forEach((lv) => { lv.lessons = lessonOrder.filter((l) => l.level === lv.id); lv.lessons.forEach((l, k) => { l.k = k + 1; }); });
  }
  const lessonById = (id) => lessonOrder.find((l) => l.id === id);
  const levelOf = (l) => SC.levels.find((x) => x.id === l.level);

  /* ---------- theme ---------- */
  function applyTheme() {
    const r = document.documentElement;
    if (state.theme === 'system') r.removeAttribute('data-theme'); else r.setAttribute('data-theme', state.theme);
    const b = $('#theme-btn'); if (b) b.querySelector('span').textContent = { system: 'Auto', light: 'Light', dark: 'Dark' }[state.theme];
  }

  /* ---------- runner status ---------- */
  async function pingRunner() {
    try {
      const r = await fetch('/runner/health', { cache: 'no-store' });
      state.runner = r.ok;
    } catch { state.runner = false; }
    const el = $('#runner');
    if (el) { el.className = 'runner ' + (state.runner ? 'on' : 'off'); el.querySelector('span').textContent = state.runner ? 'Runner online' : 'Runner offline'; }
    $$('.run-btn:not(.stop)').forEach((b) => { b.disabled = !state.runner; b.title = state.runner ? '' : 'Start the runner with: npm start'; });
    $$('.offline-slot').forEach((s) => { s.innerHTML = state.runner ? '' : offlineBanner(); });
  }
  const offlineBanner = () => `<div class="offline"><b>The live runner is offline.</b> You can still read everything. To run scripts on your machine, open a terminal in the project folder and run <code>npm start</code>, then open <code>http://localhost:4173</code>.</div>`;

  /* ---------- blocks ---------- */
  function kindOf(lang, code) {
    if (!code) return 'script';
    if (lang === 'ts') return /@playwright\/test|^\s*test(\.describe)?\(/m.test(code) ? 'test' : 'script';
    return /^\s*(async\s+)?def\s+test_/m.test(code) ? 'test' : 'script';
  }
  const defaultFile = (lang, code) => ({ ts: { script: 'main.mts', test: 'main.spec.ts' }, py: { script: 'main.py', test: 'test_main.py' } }[lang][kindOf(lang, code)]);

  let uid = 0;
  function renderBlock(b, ctx) {
    switch (b.type) {
      case 'p': return `<p>${b.html}</p>`;
      case 'h': { const id = b.id || slug(b.text); const lv = b.level || 2; ctx.toc.push({ id, text: b.text, lv }); return `<h${lv} id="${id}">${esc(b.text)}</h${lv}>`; }
      case 'list': return `<${b.ordered ? 'ol' : 'ul'}>${b.items.map((i) => `<li>${i}</li>`).join('')}</${b.ordered ? 'ol' : 'ul'}>`;
      case 'callout': {
        const tone = b.tone || 'note';
        const title = b.title || { note: 'Note', tip: 'Tip', warn: 'Watch out', danger: 'Common trap', py: 'Python note' }[tone] || 'Note';
        const cls = { tip: '', note: '', warn: 'warn', danger: 'danger', py: 'py' }[tone] ?? '';
        return `<aside class="callout ${cls}"><strong class="t">${esc(title)}</strong>${(Array.isArray(b.html) ? b.html : [b.html]).map((p) => `<p>${p}</p>`).join('')}</aside>`;
      }
      case 'table': return `<div class="tbl-wrap"><table class="tbl"><thead><tr>${b.head.map((h) => `<th>${h}</th>`).join('')}</tr></thead><tbody>${b.rows.map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
      case 'cards': return `<div class="cards">${b.items.map((c) => `<div class="card"><h4>${c.title}</h4><p>${c.html}</p></div>`).join('')}</div>`;
      case 'diagram': {
        const body = b.html ?? (typeof window.DIAGRAMS[b.id] === 'function' ? window.DIAGRAMS[b.id]() : window.DIAGRAMS[b.id] || '');
        return `<figure class="diagram">${body}${b.caption ? `<figcaption>${b.caption}</figcaption>` : ''}</figure>`;
      }
      case 'cmd': return renderCmd(b);
      case 'code': case 'exercise': return renderCode(b, ctx);
      case 'quiz': return renderQuiz(b);
      default: return '';
    }
  }

  function renderCmd(b) {
    const id = `cm${++uid}`;
    blocks.set(id, { cmd: true, b });
    const lang = state.lang;
    const text = b[lang] ?? b.ts ?? b.py ?? '';
    return `<div class="code cmd" id="${id}" data-cb="${id}"><div class="code-bar"><span class="fname">terminal</span>${langSeg()}<button class="ic-btn" data-act="copy">Copy</button></div><div class="code-body"><pre><code>${esc(text)}</code></pre></div></div>`;
  }
  const langSeg = () => `<div class="seg" role="group" aria-label="Language"><button data-act="lang" data-lang="ts" aria-pressed="${state.lang === 'ts'}">TS</button><button data-act="lang" data-lang="py" aria-pressed="${state.lang === 'py'}">PY</button></div>`;

  function renderCode(b, ctx) {
    const id = `cb${++uid}`;
    const st = { b, id, edited: {}, editing: false, abort: null, last: null };
    blocks.set(id, st);
    if (b.type === 'exercise' && ctx) ctx.hasExercise = true;
    const runnable = !!b.run || b.type === 'exercise';
    const pre = b.type === 'exercise' ? `<div class="callout" style="margin:0 0 0;border-radius:12px 12px 0 0;border-bottom:0"><strong class="t">Your turn</strong><p>${b.prompt}</p>${b.hint ? `<details style="margin-top:8px"><summary style="cursor:pointer">Hint</summary><p style="margin-top:6px">${b.hint}</p></details>` : ''}</div>` : '';
    return `${pre}<div class="code" id="${id}" data-cb="${id}"${pre ? ' style="border-radius:0 0 12px 12px"' : ''}>
      <div class="code-bar"><span class="fname"></span>${langSeg()}<button class="ic-btn" data-act="copy">Copy</button>${runnable ? '<button class="ic-btn" data-act="edit" aria-pressed="false">Edit</button><button class="ic-btn" data-act="reset" hidden>Reset</button>' : ''}${runnable ? '<button class="run-btn" data-act="run">▶ Run on stage</button>' : ''}</div>
      <div class="code-body"></div>
      ${runnable ? `<div class="opts"><label><input type="checkbox" data-opt="headed"> Watch it live (opens a real browser window)</label><label>Slow-mo <select data-opt="slow"><option value="0">off</option><option value="250">250 ms</option><option value="600">600 ms</option><option value="1200">1200 ms</option></select></label><span class="sp"></span><span class="offline-hint"></span></div>
      <div class="stage" hidden></div>` : ''}
      <div class="code-note" hidden></div>
    </div>`;
  }

  function currentCode(st) {
    const lang = state.lang;
    return st.edited[lang] ?? st.b[lang];
  }

  function paintBlock(id) {
    const st = blocks.get(id); const root = document.getElementById(id);
    if (!st || !root) return;
    const lang = state.lang;
    $$('[data-act="lang"]', root).forEach((x) => x.setAttribute('aria-pressed', String(x.dataset.lang === lang)));
    if (st.cmd) { $('pre code', root).textContent = st.b[lang] ?? st.b.ts ?? st.b.py ?? ''; return; }
    const b = st.b; const code = currentCode(st); const body = $('.code-body', root); const note = $('.code-note', root);
    const fnameEl = $('.fname', root);
    const runBtn = $('.run-btn', root);
    if (code == null) {
      fnameEl.textContent = lang === 'ts' ? 'TypeScript' : 'Python';
      body.innerHTML = `<pre><code class="tk-com">${lang === 'py' ? '# ' : '// '}${esc((b.missing && b.missing[lang]) || (lang === 'py' ? 'No Python version of this example.' : 'No TypeScript version of this example.'))}</code></pre>`;
      if (runBtn) runBtn.hidden = true;
      $('[data-act="edit"]', root) && ($('[data-act="edit"]', root).hidden = true);
    } else {
      if (runBtn) runBtn.hidden = false;
      $('[data-act="edit"]', root) && ($('[data-act="edit"]', root).hidden = false);
      fnameEl.textContent = (b.file && b.file[lang]) || b.title || defaultFile(lang, code);
      if (b.title && !(b.file && b.file[lang])) fnameEl.textContent = `${b.title} · ${defaultFile(lang, code)}`;
      if (st.editing) {
        body.innerHTML = `<textarea class="editor" spellcheck="false" aria-label="Editable code" rows="${Math.min(28, code.split('\n').length + 1)}"></textarea>`;
        const ta = $('textarea', body); ta.value = code;
        ta.addEventListener('input', () => { st.edited[lang] = ta.value; $('[data-act="reset"]', root).hidden = false; });
        ta.addEventListener('keydown', (e) => {
          if (e.key === 'Tab') { e.preventDefault(); const s = ta.selectionStart; ta.setRangeText('  ', s, ta.selectionEnd, 'end'); st.edited[lang] = ta.value; }
          if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); run(id); }
        });
      } else {
        const extras = (b.extra && b.extra[lang]) || null;
        body.innerHTML = `<pre><code>${Highlight.html(code, lang)}</code></pre>` + (extras ? Object.entries(extras).map(([name, c]) => `<details open style="border-top:1px solid var(--code-line)"><summary style="padding:8px 16px;color:var(--code-muted);font:500 12.5px var(--mono);cursor:pointer">also in this run: ${esc(name)}</summary><pre><code>${Highlight.html(c, lang)}</code></pre></details>`).join('') : '');
      }
    }
    const n = (b.note && (b.note[lang] ?? (typeof b.note === 'string' ? b.note : null)));
    if (n) { note.hidden = false; note.innerHTML = n; } else note.hidden = true;
    const hd = $('[data-opt="headed"]', root); if (hd) hd.checked = state.headed;
    const sl = $('[data-opt="slow"]', root); if (sl) sl.value = String(state.slow);
    $('[data-act="reset"]', root) && ($('[data-act="reset"]', root).hidden = st.edited[lang] == null);
  }
  const paintAll = () => blocks.forEach((_, id) => paintBlock(id));

  /* ---------- running ---------- */
  const stripAnsi = (s) => s.replace(/\x1b\[[0-9;]*[A-Za-z]/g, '');
  function fmtLog(text) {
    return esc(text).split('\n').map((l) => {
      if (/✘|✗|\bError\b|Traceback|FAILED|failed|AssertionError|Timeout|TimeoutError|\bE\s{3}/.test(l)) return `<span class="e">${l}</span>`;
      if (/^\s*(✓|ok \d|\.+\s*\[)|\bpassed\b/.test(l)) return `<span class="g">${l}</span>`;
      if (/^\[stage\]/.test(l)) return `<span class="d">${l}</span>`;
      return l;
    }).join('\n');
  }

  async function run(id) {
    const st = blocks.get(id); const root = document.getElementById(id);
    if (!st || !root) return;
    if (st.abort) { st.abort.abort(); return; }
    const lang = state.lang; const code = currentCode(st);
    if (code == null || !state.runner) return;
    const stage = $('.stage', root); const btn = $('.run-btn', root);
    const extras = (st.b.extra && st.b.extra[lang]) || {};
    stage.hidden = false;
    stage.innerHTML = `<div class="stage-head"><span class="lbl">Stage</span><span class="chip run">Running</span><code></code><span class="sp"></span></div><pre class="log" aria-live="polite"></pre><div class="shots"></div><div class="stage-actions"></div>`;
    const chip = $('.chip', stage), cmdEl = $('code', stage), log = $('.log', stage), shots = $('.shots', stage), acts = $('.stage-actions', stage);
    let raw = '';
    st.abort = new AbortController();
    btn.textContent = '■ Stop'; btn.classList.add('stop');
    const files = [];
    try {
      const res = await fetch('/runner/run', {
        method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Stagecraft': '1' }, signal: st.abort.signal,
        body: JSON.stringify({ lang, code, extraFiles: extras, headed: state.headed, slowMo: state.slow }),
      });
      const reader = res.body.getReader(); const dec = new TextDecoder(); let buf = '';
      for (;;) {
        const { done, value } = await reader.read(); if (done) break;
        buf += dec.decode(value, { stream: true });
        let ix;
        while ((ix = buf.indexOf('\n')) >= 0) {
          const line = buf.slice(0, ix); buf = buf.slice(ix + 1); if (!line) continue;
          const ev = JSON.parse(line);
          if (ev.t === 'start') cmdEl.textContent = ev.cmd;
          else if (ev.t === 'out' || ev.t === 'err') { raw += stripAnsi(ev.s); log.innerHTML = fmtLog(raw.trimEnd()); log.scrollTop = log.scrollHeight; }
          else if (ev.t === 'file') files.push(ev);
          else if (ev.t === 'end') {
            chip.className = 'chip ' + (ev.ok ? 'ok' : 'bad'); chip.textContent = ev.ok ? 'Passed' : `Failed (exit ${ev.code})`;
            const sp = $('.sp', stage); sp.insertAdjacentHTML('afterend', `<span style="color:var(--code-muted)">${(ev.ms / 1000).toFixed(1)}s</span>`);
          }
        }
      }
    } catch (err) {
      if (err.name === 'AbortError') { chip.className = 'chip bad'; chip.textContent = 'Stopped'; }
      else { chip.className = 'chip bad'; chip.textContent = 'Runner error'; log.textContent += `\n${err.message}`; }
    }
    if (!raw.trim()) log.innerHTML = '<span class="d">(no console output; check the screenshot below)</span>';
    shots.innerHTML = files.filter((f) => f.kind === 'image').map((f) => `<a class="shot" href="${f.url}" data-act="zoom"><img src="${f.url}" alt="Screenshot ${esc(f.name)}"><span>${esc(f.name)}</span></a>`).join('');
    const trace = files.find((f) => f.kind === 'trace'); const video = files.find((f) => f.kind === 'video');
    acts.innerHTML = (trace ? `<button data-act="trace" data-url="${trace.url}">Open trace viewer</button>` : '') + (video ? `<a href="${video.url}" target="_blank" rel="noopener">Watch recording</a>` : '');
    st.abort = null; btn.textContent = '▶ Run on stage'; btn.classList.remove('stop');
  }

  /* ---------- quiz ---------- */
  function renderQuiz(b) {
    return `<div class="quiz" data-answer="${b.answer}"><div class="quiz-label">Check yourself</div><p class="q">${b.q}</p>${b.options.map((o, i) => `<button class="opt" data-act="quiz" data-i="${i}">${o}</button>`).join('')}<p class="why" hidden>${b.why || ''}</p></div>`;
  }

  /* ---------- pages ---------- */
  const mark = (n) => (state.done.has(n) ? ' done' : '');
  const fmtMin = (l) => `${l.minutes || 10} min`;

  function renderBlocks(list, ctx) { return list.map((b) => renderBlock(b, ctx)).join('\n'); }

  function viewLesson(id) {
    const l = lessonById(id);
    if (!l) return viewNotFound();
    const lv = levelOf(l);
    const ctx = { toc: [] };
    const body = renderBlocks(l.blocks, ctx);
    const prev = lessonOrder[l.n - 2], next = lessonOrder[l.n];
    const hasRun = l.blocks.some((b) => b.run || b.type === 'exercise');
    document.title = `${l.title} · Stagecraft`;
    $('#crumb').innerHTML = `Level ${lv.n} · ${esc(lv.title)} › <b>${esc(l.title)}</b>`;
    const goals = (l.goals || []).map((g) => `<li>${g}</li>`).join('');
    $('#main').innerHTML = `<article class="lesson">
      <header class="lesson-head">
        <div class="eyebrow"><span>Level ${lv.n}</span><span>Lesson ${l.k} of ${lv.lessons.length}</span><span>${fmtMin(l)}</span>${hasRun ? '<span>Runnable</span>' : ''}</div>
        <h1 class="title">${esc(l.title)}</h1>
        <p class="lede">${l.summary}</p>
        ${goals ? `<ul class="goals">${goals}</ul>` : ''}
      </header>
      <div class="prose"><div class="offline-slot"></div>${body}
        <div class="lesson-foot">
          <div class="complete"><span>${state.done.has(l.id) ? 'You completed this lesson.' : 'Done with this one?'}</span><button class="btn ${state.done.has(l.id) ? 'ghost' : ''}" data-act="complete" data-id="${l.id}">${state.done.has(l.id) ? 'Mark as not done' : 'Mark complete'}</button></div>
          ${prev ? `<a class="pager" href="#/lesson/${prev.id}"><small>Previous</small><b>${esc(prev.title)}</b></a>` : ''}
          ${next ? `<a class="pager next" href="#/lesson/${next.id}"><small>Next up</small><b>${esc(next.title)}</b></a>` : `<a class="pager next" href="#/"><small>That's the path</small><b>Back to the map</b></a>`}
        </div>
      </div>
      <nav class="toc" aria-label="On this page"><b>On this page</b>${ctx.toc.filter((t) => t.lv === 2).map((t) => `<a href="#${t.id}" data-toc="${t.id}">${esc(t.text)}</a>`).join('')}</nav>
    </article>`;
    setNav(`#/lesson/${l.id}`);
    afterRender();
  }

  function viewPage(id) {
    const p = SC.pages[id]; if (!p) return viewNotFound();
    const ctx = { toc: [] };
    document.title = `${p.title} · Stagecraft`;
    $('#crumb').innerHTML = `<b>${esc(p.title)}</b>`;
    const body = renderBlocks(p.blocks || [], ctx);
    $('#main').innerHTML = `<article class="lesson"><header class="lesson-head"><div class="eyebrow"><span>${esc(p.eyebrow || 'Reference')}</span></div><h1 class="title">${esc(p.title)}</h1><p class="lede">${p.lede || ''}</p></header><div class="prose"><div class="offline-slot"></div>${body}</div><nav class="toc" aria-label="On this page"><b>On this page</b>${ctx.toc.filter((t) => t.lv === 2).map((t) => `<a href="#${t.id}" data-toc="${t.id}">${esc(t.text)}</a>`).join('')}</nav></article>`;
    setNav(`#/${id}`);
    afterRender();
  }

  function viewNotFound() {
    $('#main').innerHTML = `<div class="prose"><h1 class="title">Not on the program</h1><p>That page does not exist. <a href="#/">Back to the map</a>.</p></div>`;
  }

  const HERO = {
    type: 'code', run: true, title: 'hero',
    ts: `import { chromium } from 'playwright';

const browser = await chromium.launch();
const page = await browser.newPage();
await page.goto('http://localhost:4173/demo/');

// Pick a genre, then add the first show that appears.
await page.getByLabel('Genre').selectOption('Comedy');
await page.getByRole('button', { name: 'Add to cart' })
  .first().click();

const count = await page.getByTestId('cart-count').textContent();
console.log('Cart count:', count);
await page.screenshot({ path: 'comedy.png' });
await browser.close();`,
    py: `from playwright.sync_api import sync_playwright

with sync_playwright() as p:
    browser = p.chromium.launch()
    page = browser.new_page()
    page.goto("http://localhost:4173/demo/")

    # Pick a genre, then add the first show that appears.
    page.get_by_label("Genre").select_option("Comedy")
    page.get_by_role("button", name="Add to cart").first.click()

    count = page.get_by_test_id("cart-count").text_content()
    print("Cart count:", count)
    page.screenshot(path="comedy.png")
    browser.close()`,
    file: { ts: 'hero.mts', py: 'hero.py' },
  };

  function viewHome() {
    document.title = 'Stagecraft';
    $('#crumb').innerHTML = '<b>Learning path</b>';
    const total = lessonOrder.length; const done = lessonOrder.filter((l) => state.done.has(l.id)).length;
    const resume = lessonOrder.find((l) => !state.done.has(l.id)) || lessonOrder[0];
    const lastId = store.get('last', null); const last = lastId && lessonById(lastId);
    const ctx = { toc: [] };
    $('#main').innerHTML = `
      <section class="home-hero">
        <div>
          <div class="eyebrow"><span>Playwright</span><span>TypeScript &amp; Python</span><span>v1.66</span></div>
          <h1>Drive the browser. <em>Ship tests</em> that hold.</h1>
          <p class="lede">A hands-on route from your first <code>page.goto()</code> to parallel, traced, CI-ready suites. Every example runs for real, on your machine, against a practice site that ships with this guide.</p>
          <div class="hero-cta"><a class="btn" href="#/lesson/${(last || resume).id}">${done ? 'Resume: ' + esc((last || resume).title) : 'Start lesson 1'}</a><a class="btn ghost" href="#/map">See everything Playwright can do</a></div>
          <div class="progress-line"><span>${done} of ${total} lessons</span><div class="bar"><i style="width:${total ? (done / total) * 100 : 0}%"></i></div></div>
        </div>
        <div><div class="offline-slot"></div>${renderBlock(HERO, ctx)}<p class="muted" style="color:var(--muted);font-size:13.5px;margin:10px 2px 0">This is a real run. Press the button: a headless Chromium opens the practice site, filters shows and clicks, then hands you a screenshot.</p></div>
      </section>
      <h2 class="section-title">The learning path</h2>
      <div class="path">${SC.levels.map((lv) => `
        <section class="level"><div class="num" aria-hidden="true">${lv.n}</div>
          <div class="box"><h3>${esc(lv.title)}</h3><p class="blurb">${lv.blurb}</p>
          <ul>${lv.lessons.map((l) => `<li class="${state.done.has(l.id) ? 'done' : ''}"><a href="#/lesson/${l.id}"><span>${esc(l.title)}</span><small>${fmtMin(l)}</small></a></li>`).join('')}</ul></div></section>`).join('')}
      </div>
      <h2 class="section-title">Tools of the trade</h2>
      <div class="tools">
        <a class="tool" href="#/map"><b>Capability map</b><span>Every Playwright feature, who supports it (library, TS runner, pytest), and where to learn it.</span></a>
        <a class="tool" href="#/cheatsheet"><b>Cheatsheet</b><span>Locators, actions, assertions and CLI flags, side by side in both languages.</span></a>
        <a class="tool" href="#/playground"><b>Playground</b><span>Write or load any example, run it headed or headless, and keep your edits.</span></a>
        <a class="tool" href="#/practice"><b>Practice site</b><span>Playhouse Box Office: a fake theatre site with dialogs, frames, uploads, flaky APIs and more.</span></a>
      </div>`;
    setNav('#/');
    afterRender();
  }

  function viewPlayground() {
    document.title = 'Playground · Stagecraft';
    $('#crumb').innerHTML = '<b>Playground</b>';
    const runnables = [];
    lessonOrder.forEach((l) => l.blocks.forEach((b, i) => { if ((b.run || b.type === 'exercise') && (b.ts || b.py)) runnables.push({ l, b, i }); }));
    const blank = { type: 'code', run: true, title: 'scratch', file: { ts: 'scratch.mts', py: 'scratch.py' },
      ts: `import { chromium } from 'playwright';\n\nconst browser = await chromium.launch();\nconst page = await browser.newPage();\nawait page.goto('http://localhost:4173/demo/');\n\n// Try something here\nconsole.log(await page.title());\n\nawait browser.close();`,
      py: `from playwright.sync_api import sync_playwright\n\nwith sync_playwright() as p:\n    browser = p.chromium.launch()\n    page = browser.new_page()\n    page.goto("http://localhost:4173/demo/")\n\n    # Try something here\n    print(page.title())\n\n    browser.close()` };
    const ctx = { toc: [] };
    $('#main').innerHTML = `<article class="lesson"><header class="lesson-head"><div class="eyebrow"><span>Workshop</span></div><h1 class="title">Playground</h1><p class="lede">Load any runnable example from the lessons, change it, and run it. <kbd>Ctrl</kbd>+<kbd>Enter</kbd> runs while you type.</p></header>
      <div class="prose pg"><div class="offline-slot"></div>
        <div class="pg-bar"><label for="preset" class="muted" style="color:var(--muted)">Start from</label>
          <select id="preset"><option value="blank">Blank scratch file</option>${runnables.map((r, ix) => `<option value="${ix}">${esc(r.l.title)}${r.b.title ? ' — ' + esc(r.b.title) : ''} (#${r.i + 1})</option>`).join('')}</select></div>
        <div id="pg-slot"></div>
        <aside class="callout"><strong class="t">Practice site</strong><p>Pages live at <code>http://localhost:4173/demo/</code>: <a href="/demo/index.html" target="_blank" rel="noopener">shows</a>, <a href="/demo/widgets.html" target="_blank" rel="noopener">widgets</a>, <a href="/demo/checkout.html" target="_blank" rel="noopener">checkout</a>, <a href="/demo/login.html" target="_blank" rel="noopener">login</a>. See <a href="#/practice">the practice-site guide</a> for what to try on each.</p></aside>
      </div></article>`;
    const slot = $('#pg-slot');
    const load = (v) => { const blk = v === 'blank' ? blank : { ...runnables[Number(v)].b, type: 'code', run: true, note: null }; slot.innerHTML = renderBlock(blk, ctx); afterRender(); };
    $('#preset').addEventListener('change', (e) => load(e.target.value));
    load('blank');
    setNav('#/playground');
    afterRender();
  }

  function setNav(href) {
    $$('.nav-link').forEach((a) => { if (a.getAttribute('href') === href) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
  }

  /* ---------- post-render wiring ---------- */
  let tocObs;
  function afterRender() {
    paintAll();
    pingRunner();
    if (tocObs) tocObs.disconnect();
    const heads = $$('.prose h2[id]');
    if (heads.length && 'IntersectionObserver' in window) {
      tocObs = new IntersectionObserver((es) => es.forEach((en) => { if (en.isIntersecting) { $$('.toc a').forEach((a) => a.classList.toggle('on', a.dataset.toc === en.target.id)); } }), { rootMargin: '-80px 0px -70% 0px' });
      heads.forEach((h) => tocObs.observe(h));
    }
  }

  /* ---------- nav rail ---------- */
  function renderRail() {
    const groups = SC.levels.map((lv) => `<div class="nav-group"><h3><span>Level ${lv.n} · ${esc(lv.title)}</span></h3>${lv.lessons.map((l) => `<a class="nav-link${mark(l.id)}" href="#/lesson/${l.id}"><span class="dot">${state.done.has(l.id) ? '✓' : ''}</span><span>${esc(l.title)}</span><small>${l.minutes || 10}m</small></a>`).join('')}</div>`).join('');
    $('#rail-nav').innerHTML = `<div class="nav-group"><a class="nav-link" href="#/"><span class="dot"></span><span>Learning path</span><small></small></a></div>${groups}
      <div class="nav-group"><h3><span>Tools</span></h3>
        <a class="nav-link" href="#/map"><span class="dot"></span><span>Capability map</span><small></small></a>
        <a class="nav-link" href="#/cheatsheet"><span class="dot"></span><span>Cheatsheet</span><small></small></a>
        <a class="nav-link" href="#/playground"><span class="dot"></span><span>Playground</span><small></small></a>
        <a class="nav-link" href="#/practice"><span class="dot"></span><span>Practice site</span><small></small></a></div>`;
  }

  /* ---------- search ---------- */
  let index = [];
  function buildIndex() {
    index = lessonOrder.map((l) => {
      const text = [l.summary, ...(l.goals || []), ...l.blocks.flatMap((b) => [b.text, b.html, b.q, b.prompt, b.ts, b.py, b.title, ...(b.items || []).map((i) => (typeof i === 'string' ? i : i.html))])].map(strip).join(' ');
      return { id: l.id, title: l.title, sub: strip(l.summary), blob: (l.title + ' ' + text).toLowerCase(), href: `#/lesson/${l.id}` };
    });
    ['map', 'cheatsheet', 'practice'].forEach((k) => { const p = SC.pages[k]; if (p) index.push({ id: k, title: p.title, sub: strip(p.lede), blob: (p.title + ' ' + strip(p.lede) + ' ' + (p.blocks || []).map((b) => strip([b.text, b.html, ...(b.rows || []).flat(), ...(b.items || []).map((i) => (typeof i === 'string' ? i : i.html || ''))].join(' '))).join(' ')).toLowerCase(), href: `#/${k}` }); });
  }
  function openSearch() { const d = $('#search'); d.showModal(); $('#q').value = ''; renderResults(''); $('#q').focus(); }
  function renderResults(q) {
    const terms = q.toLowerCase().split(/\s+/).filter(Boolean); const ul = $('#results');
    const hits = (terms.length ? index.filter((r) => terms.every((t) => r.blob.includes(t))).map((r) => ({ r, s: terms.reduce((a, t) => a + (r.title.toLowerCase().includes(t) ? 5 : 0) + (r.blob.split(t).length - 1 > 3 ? 1 : 0), 0) })).sort((a, b) => b.s - a.s).map((x) => x.r) : index).slice(0, 12);
    ul.innerHTML = hits.length ? hits.map((r, i) => `<li><a href="${r.href}" class="${i === 0 ? 'sel' : ''}">${esc(r.title)}<small>${esc(r.sub.slice(0, 110))}${r.sub.length > 110 ? '…' : ''}</small></a></li>`).join('') : '<li class="none">Nothing matches. Try a single word, like “locator” or “trace”.</li>';
  }

  /* ---------- events ---------- */
  document.addEventListener('click', (ev) => {
    const toc = ev.target.closest('a[data-toc]');
    if (toc) { ev.preventDefault(); document.getElementById(toc.dataset.toc)?.scrollIntoView({ behavior: 'smooth' }); return; }
    const t = ev.target.closest('[data-act]'); if (!t) return;
    const act = t.dataset.act; const root = t.closest('[data-cb]'); const id = root && root.dataset.cb;
    if (act === 'lang') { state.lang = t.dataset.lang; store.set('lang', state.lang); syncLang(); }
    else if (act === 'copy') { const st = blocks.get(id); const txt = st.cmd ? (st.b[state.lang] ?? st.b.ts ?? st.b.py) : currentCode(st); navigator.clipboard?.writeText(txt || ''); t.textContent = 'Copied'; setTimeout(() => (t.textContent = 'Copy'), 1200); }
    else if (act === 'edit') { const st = blocks.get(id); st.editing = !st.editing; t.setAttribute('aria-pressed', String(st.editing)); t.textContent = st.editing ? 'Done' : 'Edit'; paintBlock(id); if (st.editing) $('textarea', root)?.focus(); }
    else if (act === 'reset') { const st = blocks.get(id); delete st.edited[state.lang]; paintBlock(id); }
    else if (act === 'run') run(id);
    else if (act === 'zoom') { ev.preventDefault(); const d = $('#lightbox'); $('img', d).src = t.getAttribute('href'); d.showModal(); }
    else if (act === 'trace') { fetch('/runner/show-trace', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Stagecraft': '1' }, body: JSON.stringify({ url: t.dataset.url }) }); t.textContent = 'Opening… (a window appears on your desktop)'; }
    else if (act === 'complete') { const k = t.dataset.id; state.done.has(k) ? state.done.delete(k) : state.done.add(k); store.set('done', [...state.done]); renderRail(); setNav(location.hash); route(true); }
    else if (act === 'quiz') {
      const quiz = t.closest('.quiz'); const right = Number(quiz.dataset.answer); const i = Number(t.dataset.i);
      $$('.opt', quiz).forEach((o, k) => { o.classList.toggle('right', k === right); o.classList.toggle('wrong', k === i && i !== right); });
      $('.why', quiz).hidden = false;
    }
  });
  document.addEventListener('change', (ev) => {
    const o = ev.target.dataset && ev.target.dataset.opt; if (!o) return;
    if (o === 'headed') { state.headed = ev.target.checked; store.set('headed', state.headed); }
    if (o === 'slow') { state.slow = Number(ev.target.value); store.set('slow', state.slow); }
    $$('[data-opt="headed"]').forEach((x) => (x.checked = state.headed)); $$('[data-opt="slow"]').forEach((x) => (x.value = String(state.slow)));
  });
  function syncLang() { $$('#rail .seg [data-lang]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.lang === state.lang))); paintAll(); }

  document.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); openSearch(); }
    else if (e.key === '/' && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName) && !$('#search').open) { e.preventDefault(); openSearch(); }
  });

  /* ---------- router ---------- */
  function route(keepScroll) {
    blocks.clear(); uid = 0;
    const h = location.hash || '#/'; const m = /^#\/([\w-]+)(?:\/([\w-]+))?/.exec(h);
    const view = m ? m[1] : '';
    document.body.classList.remove('nav-open');
    if (!view) viewHome();
    else if (view === 'lesson') { store.set('last', m[2]); viewLesson(m[2]); }
    else if (view === 'playground') viewPlayground();
    else if (SC.pages[view]) viewPage(view);
    else viewNotFound();
    if (!keepScroll) window.scrollTo(0, 0);
    $$('#rail .nav-link').forEach((a) => a.removeAttribute('aria-current')); setNav(h === '' ? '#/' : h);
  }

  function init() {
    prepare(); buildIndex();
    $('#rail-nav').insertAdjacentHTML('beforebegin', '');
    renderRail();
    $('#lang-slot').innerHTML = langSeg();
    applyTheme();
    $('#theme-btn').addEventListener('click', () => { state.theme = { system: 'light', light: 'dark', dark: 'system' }[state.theme]; store.set('theme', state.theme); applyTheme(); });
    $('#menu-btn').addEventListener('click', () => document.body.classList.toggle('nav-open'));
    $('#search-btn').addEventListener('click', openSearch);
    $('#q').addEventListener('input', (e) => renderResults(e.target.value));
    $('#q').addEventListener('keydown', (e) => { if (e.key === 'Enter') { const a = $('#results a'); if (a) { location.hash = a.getAttribute('href'); $('#search').close(); } } });
    $('#results').addEventListener('click', () => $('#search').close());
    $('#search').addEventListener('click', (e) => { if (e.target.id === 'search') e.target.close(); });
    $('#lightbox').addEventListener('click', (e) => e.currentTarget.close());
    window.addEventListener('hashchange', () => { if (!/^#[^/]/.test(location.hash)) route(); });
    setInterval(pingRunner, 15000);
    route();
  }
  window.addEventListener('DOMContentLoaded', init);
})();

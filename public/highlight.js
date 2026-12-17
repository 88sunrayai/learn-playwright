// Tiny TS / Python / shell tokenizer. Good enough for lesson snippets, no dependencies.
(function () {
  const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

  const TS_KW = new Set('import export from as default const let var function async await return if else for while of in new class extends implements interface type enum public private protected readonly static throw try catch finally switch case break continue typeof instanceof void null undefined true false this super satisfies declare namespace abstract'.split(' '));
  const PY_KW = new Set('import from as def class return if elif else for while in not and or is None True False try except finally raise with lambda pass break continue yield global nonlocal async await del assert'.split(' '));

  function tokenize(code, lang) {
    const kw = lang === 'py' ? PY_KW : TS_KW;
    const out = [];
    let i = 0;
    const push = (cls, text) => out.push(cls ? `<span class="tk-${cls}">${esc(text)}</span>` : esc(text));
    const n = code.length;
    let prevSig = '';
    while (i < n) {
      const c = code[i];
      const two = code.slice(i, i + 2);
      // comments
      if ((lang === 'ts' && two === '//') || (lang === 'py' && c === '#') || (lang === 'sh' && c === '#')) {
        let j = code.indexOf('\n', i); if (j < 0) j = n;
        push('com', code.slice(i, j)); i = j; continue;
      }
      if (lang === 'ts' && two === '/*') {
        let j = code.indexOf('*/', i + 2); j = j < 0 ? n : j + 2;
        push('com', code.slice(i, j)); i = j; continue;
      }
      // strings
      if (c === '"' || c === "'" || c === '`') {
        let q = c; let j = i + 1;
        if (lang === 'py' && code.slice(i, i + 3) === q.repeat(3)) {
          const end = code.indexOf(q.repeat(3), i + 3); j = end < 0 ? n : end + 3;
        } else {
          while (j < n && code[j] !== q) { if (code[j] === '\\') j++; if (q !== '`' && code[j] === '\n') break; j++; }
          j = Math.min(n, j + 1);
        }
        push('str', code.slice(i, j)); i = j; prevSig = 'str'; continue;
      }
      // python decorators
      if (lang === 'py' && c === '@' && /[A-Za-z_]/.test(code[i + 1] || '')) {
        const m = /^@[\w.]+/.exec(code.slice(i)); push('dec', m[0]); i += m[0].length; continue;
      }
      // numbers
      if (/[0-9]/.test(c) && !/[\w$]/.test(code[i - 1] || '')) {
        const m = /^(0x[0-9a-f_]+|\d[\d_]*(\.\d+)?(e[+-]?\d+)?)/i.exec(code.slice(i));
        push('num', m[0]); i += m[0].length; continue;
      }
      // identifiers
      if (/[A-Za-z_$]/.test(c)) {
        const m = /^[A-Za-z_$][\w$]*/.exec(code.slice(i)); const w = m[0];
        let k = i + w.length; while (code[k] === ' ') k++;
        const nextParen = code[k] === '(';
        const afterDot = code[i - 1] === '.';
        if (kw.has(w) && !afterDot) push('kw', w);
        else if (nextParen) push('fn', w);
        else if (/^[A-Z][a-z]/.test(w) && !afterDot) push('type', w);
        else push('', w);
        i += w.length; continue;
      }
      push('', c); i++;
    }
    return out.join('');
  }

  window.Highlight = { html: (code, lang) => tokenize(code, lang), esc };
})();

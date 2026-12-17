// Diagram builders. Each returns an HTML string; lessons reference them by spec:
//   { type: 'diagram', spec: D.flow({...}), caption: '...' }   or   { type: 'diagram', id: 'architecture' }
(function () {
  const e = (s) => String(s ?? '');
  const node = (n) => {
    if (typeof n === 'string') n = { t: n };
    return `<div class="dg-node ${e(n.tone)}"><b>${e(n.t)}</b>${n.s ? `<small>${e(n.s)}</small>` : ''}</div>`;
  };

  const D = {
    // Horizontal (or vertical) chain of nodes joined by arrows. loop: label drawn as a dashed return path.
    flow({ nodes, dir = 'row', loop }) {
      const parts = nodes.map(node).join('<span class="dg-arrow" aria-hidden="true"></span>');
      return `<div class="dg-scroll"><div class="dg-flow ${dir === 'col' ? 'col' : ''}">${parts}</div>${loop ? `<div class="dg-loop">↻ ${e(loop)}</div>` : ''}</div>`;
    },
    // Stacked rows, each with a label on the left and a set of items.
    layers(rows) {
      return `<div class="dg-layers">${rows.map((r) => `<div class="dg-layer"><b>${e(r.label)}</b><div class="items">${r.items.map(node).join('')}</div></div>`).join('')}</div>`;
    },
    // Nested hierarchy: { t, s, tone, children: [...] }
    tree(root) {
      const li = (n) => `<li>${node(n)}${n.children && n.children.length ? `<ul>${n.children.map(li).join('')}</ul>` : ''}</li>`;
      return `<ul class="dg-tree">${li(root)}</ul>`;
    },
    // Ranked list (best option first). rung: { t, s, tag, tone: '', 'warn', 'bad' }
    ladder(rungs) {
      return `<div class="dg-ladder">${rungs.map((r) => `<div class="dg-rung ${e(r.tone)}"><div><b>${e(r.t)}</b>${r.s ? `<small>${e(r.s)}</small>` : ''}</div>${r.tag ? `<span class="tag">${e(r.tag)}</span>` : '<span></span>'}</div>`).join('')}</div>`;
    },
    // Vertical sequence. step: { t, s, tone: '', 'lime', 'pass', 'fail', mark }
    timeline(steps) {
      return `<div class="dg-timeline">${steps.map((s, i) => `<div class="dg-step ${e(s.tone)}"><i>${e(s.mark ?? i + 1)}</i><div><b>${e(s.t)}</b>${s.s ? `<span>${e(s.s)}</span>` : ''}</div></div>`).join('')}</div>`;
    },
    // Side-by-side comparison. col: { t, items: [...], tone: '', 'pine', 'lime', 'info' }
    cols(cols) {
      return `<div class="dg-cols">${cols.map((c) => `<div class="dg-col ${e(c.tone)}"><h5>${e(c.t)}</h5><ul>${c.items.map((i) => `<li>${i}</li>`).join('')}</ul></div>`).join('')}</div>`;
    },
    // Raw SVG wrapper. Use classes: box/pine/lime/info/pass/fail on <rect>, .ln (+ .lime .dash) on paths,
    // text.sm / text.mono / text.b. Add marker-end="url(#arr)" for arrowheads.
    svg(viewBox, inner) {
      return `<svg class="dg-svg" viewBox="${viewBox}" role="img" xmlns="http://www.w3.org/2000/svg"><defs><marker id="arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 z"/></marker></defs>${inner}</svg>`;
    },
  };

  window.D = D;
  window.DIAGRAMS = window.DIAGRAMS || {};
})();

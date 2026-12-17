// Shared bits for the Playhouse practice site: header + cart (kept in localStorage).
(function () {
  const here = location.pathname.split('/').pop() || 'index.html';
  const link = (href, text) => `<a href="${href}"${here === href ? ' aria-current="page"' : ''}>${text}</a>`;

  window.Cart = {
    get() { try { return JSON.parse(localStorage.getItem('cart') || '[]'); } catch { return []; } },
    set(items) { localStorage.setItem('cart', JSON.stringify(items)); document.dispatchEvent(new Event('cart-changed')); },
    add(show) { const c = this.get(); c.push({ id: show.id, title: show.title, price: show.price }); this.set(c); },
    clear() { this.set([]); },
  };

  const header = document.getElementById('site-header');
  if (header) {
    header.className = 'site';
    header.innerHTML = `
      <a class="logo" href="/demo/index.html">PLAY<span>HOUSE</span></a>
      <nav aria-label="Main">
        ${link('index.html', 'Shows')}
        ${link('widgets.html', 'Widgets')}
        ${link('checkout.html', 'Checkout')}
        ${link('account.html', 'Account')}
        ${link('a11y.html', 'Accessibility lab')}
      </nav>
      <button class="cart-btn" id="cart-toggle" aria-expanded="false" aria-controls="cart-panel">Cart (<span data-testid="cart-count">0</span>)</button>
      <aside class="cart-panel" id="cart-panel" aria-label="Shopping cart" hidden>
        <strong>Your cart</strong>
        <ul id="cart-items" style="padding-left:18px"></ul>
        <p class="muted" id="cart-empty">Your cart is empty.</p>
        <div class="row"><a class="btn" href="/demo/checkout.html">Checkout</a><button class="secondary" id="cart-clear">Clear</button></div>
      </aside>`;
    const render = () => {
      const items = Cart.get();
      header.querySelector('[data-testid="cart-count"]').textContent = items.length;
      document.getElementById('cart-items').innerHTML = items.map((i) => `<li>${i.title} — $${i.price}</li>`).join('');
      document.getElementById('cart-empty').hidden = items.length > 0;
    };
    document.getElementById('cart-toggle').addEventListener('click', (e) => {
      const panel = document.getElementById('cart-panel');
      panel.hidden = !panel.hidden;
      e.currentTarget.setAttribute('aria-expanded', String(!panel.hidden));
    });
    document.getElementById('cart-clear').addEventListener('click', () => Cart.clear());
    document.addEventListener('cart-changed', render);
    render();
  }
})();

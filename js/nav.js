// Main menu: dropdowns on desktop (hover or click), one list on phones.
(() => {
  const nav = document.getElementById('mainnav');
  if (!nav) return;
  const btn = document.querySelector('.menu-btn');
  const dds = [...nav.querySelectorAll('.dd')];
  const closeAll = (except) => dds.forEach((d) => { if (d !== except) { d.classList.remove('open'); d.firstElementChild.setAttribute('aria-expanded', 'false'); } });
  dds.forEach((d) => {
    const b = d.firstElementChild;
    b.addEventListener('click', (e) => {
      e.stopPropagation();
      const open = !d.classList.contains('open');
      closeAll(d);
      d.classList.toggle('open', open);
      b.setAttribute('aria-expanded', String(open));
    });
  });
  btn && btn.addEventListener('click', (e) => {
    e.stopPropagation();
    const open = !nav.classList.contains('show');
    nav.classList.toggle('show', open);
    btn.setAttribute('aria-expanded', String(open));
    btn.textContent = open ? 'Close' : 'Menu';
  });
  document.addEventListener('click', (e) => { if (!nav.contains(e.target)) closeAll(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') { closeAll(); } });
  nav.addEventListener('click', (e) => {
    const a = e.target.closest('.menu a');
    if (a && nav.classList.contains('show')) { nav.classList.remove('show'); btn.setAttribute('aria-expanded', 'false'); btn.textContent = 'Menu'; }
    if (a) closeAll();
  });
})();

// Notification bell: dot shows until the panel has been opened once for the current set.
(() => {
  const btn = document.querySelector('.bell-btn');
  if (!btn) return;
  const panel = document.querySelector('.bell-panel');
  const dot = btn.querySelector('.bell-dot');
  const KEY = 'slr-notes-seen';
  const ids = btn.dataset.ids.split(' ');
  const seen = new Set(JSON.parse(localStorage.getItem(KEY) || '[]'));
  const unread = ids.filter((i) => !seen.has(i));
  if (unread.length) { dot.hidden = false; dot.textContent = unread.length; }
  panel.querySelectorAll('a').forEach((a) => { if (!seen.has(a.dataset.id)) a.classList.add('new'); });
  const close = () => { panel.hidden = true; btn.setAttribute('aria-expanded', 'false'); };
  btn.addEventListener('click', (e) => {
    e.stopPropagation();
    const open = panel.hidden;
    panel.hidden = !open;
    btn.setAttribute('aria-expanded', String(open));
    if (open) { localStorage.setItem(KEY, JSON.stringify(ids)); dot.hidden = true; }
  });
  document.addEventListener('click', (e) => { if (!panel.contains(e.target)) close(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });
})();

// Dark / light mode. Dark is the default; the choice is remembered.
(() => {
  const b = document.querySelector('.theme-btn');
  if (!b) return;
  const root = document.documentElement;
  if (root.hasAttribute('data-fixed')) { b.hidden = true; return; }
  const sync = () => b.setAttribute('aria-pressed', String(root.classList.contains('lt')));
  sync();
  b.addEventListener('click', () => {
    const lt = !root.classList.contains('lt');
    root.classList.toggle('lt', lt);
    try { localStorage.setItem('slr-theme', lt ? 'light' : 'dark'); } catch (e) {}
    sync();
  });
})();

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

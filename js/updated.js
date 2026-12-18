// "Last updated" strip under the footer: when the live site was last published.
(() => {
  const foot = document.querySelector('footer.foot');
  if (!foot) return;
  // Right side of the footer's bottom line; pages with their own footer get a strip under it.
  const base = foot.querySelector('.foot-base');
  const strip = document.createElement(base ? 'span' : 'div');
  strip.className = base ? 'foot-updated' : 'updated-strip';
  strip.innerHTML = base ? 'Site last updated <span>&hellip;</span>' : '<div class="wrap">Site last updated <span>&hellip;</span></div>';
  if (base) base.append(strip); else foot.after(strip);
  const out = strip.querySelector('span');
  const show = (iso) => {
    const d = new Date(iso);
    out.textContent = d.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }) + ' at ' + d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
    out.title = d.toString();
  };
  // GitHub Pages stamps every file with the publish time, so ask the site itself, never a saved copy.
  fetch('/', { method: 'HEAD', cache: 'no-store' })
    .then((r) => r.headers.get('last-modified') || Promise.reject())
    .then(show)
    .catch(() => strip.remove());
})();

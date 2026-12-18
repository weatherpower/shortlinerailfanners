// "Last updated" strip under the footer: when the live site was last published.
(() => {
  const foot = document.querySelector('footer.foot');
  if (!foot) return;
  const strip = document.createElement('div');
  strip.className = 'updated-strip';
  strip.innerHTML = '<div class="wrap">Site last updated <span>&hellip;</span></div>';
  foot.after(strip);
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

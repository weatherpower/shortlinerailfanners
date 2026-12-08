// "Last updated" strip under the footer: the time of the newest commit to the site.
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
  const KEY = 'slr-updated';
  try { const c = JSON.parse(sessionStorage.getItem(KEY)); if (c && Date.now() - c.at < 10 * 60 * 1000) return show(c.iso); } catch (_) {}
  fetch('https://api.github.com/repos/weatherpower/shortlinerailfanners/commits?per_page=1')
    .then((r) => (r.ok ? r.json() : Promise.reject()))
    .then((c) => c[0].commit.committer.date)
    .catch(() => fetch('/data/videos.json', { cache: 'no-cache' }).then((r) => r.json()).then((d) => d.updated))
    .then((iso) => { show(iso); sessionStorage.setItem(KEY, JSON.stringify({ iso, at: Date.now() })); })
    .catch(() => strip.remove());
})();

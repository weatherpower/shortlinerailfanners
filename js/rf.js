// Shared helpers for the railfan tool pages (roster, horns, sightings, Kiamichi line).
window.RF = (() => {
  const $ = (s, el = document) => el.querySelector(s);
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const clean = (t) => t.replace(/\s*#\S+/g, '').trim() || t;
  const dur = (s) => { const m = Math.floor(s / 60), x = String(s % 60).padStart(2, '0'); return m >= 60 ? `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}:${x}` : `${m}:${x}`; };
  const day = (iso) => new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  const SIM = /trainz|run ?8/i;

  const card = (v, extra = '') => `
    <button class="card" data-id="${v.id}" data-v="${v.short ? 1 : 0}" data-title="${esc(clean(v.title))}"${v.start ? ` data-start="${v.start}"` : ''}>
      <div class="thumb"><img src="https://i.ytimg.com/vi/${v.id}/mqdefault.jpg" alt="" loading="lazy">${v.seconds ? `<span class="dur">${dur(v.seconds)}</span>` : ''}</div>
      <h3>${esc(clean(v.title))}</h3><p>${v.short ? 'Short · ' : ''}${day(v.published)}${extra}</p>
    </button>`;

  let videos;
  const loadVideos = () => videos || (videos = fetch('/data/videos.json', { cache: 'no-cache' }).then((r) => r.json()).then((d) => d.videos));

  // Video player dialog, same as the home page.
  function viewer() {
    const dlg = $('#viewer');
    if (!dlg) return;
    const open = (id, title, vertical, start) => {
      $('#viewer-frame').innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0${start ? '&start=' + start : ''}" title="${esc(title)}" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe>`;
      $('#viewer-title').textContent = title;
      $('#viewer-link').href = `https://www.youtube.com/watch?v=${id}${start ? '&t=' + start + 's' : ''}`;
      dlg.classList.toggle('vertical', vertical);
      dlg.showModal();
    };
    document.addEventListener('click', (e) => {
      const c = e.target.closest('.card[data-id]');
      if (c) open(c.dataset.id, c.dataset.title, c.dataset.v === '1', c.dataset.start);
    });
    $('#viewer-close').addEventListener('click', () => dlg.close());
    dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
    dlg.addEventListener('close', () => { $('#viewer-frame').innerHTML = ''; });
  }

  document.addEventListener('DOMContentLoaded', viewer);
  return { $, esc, clean, dur, day, card, loadVideos, SIM };
})();

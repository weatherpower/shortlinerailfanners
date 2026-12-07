// Sightings log: reads data/sightings.json. Josh posts new ones from /sightings/post/.
(() => {
  const { $, esc } = RF;
  const when = (iso) => new Date(iso).toLocaleString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' });
  const ago = (iso) => {
    const m = Math.round((Date.now() - new Date(iso)) / 60000);
    if (m < 60) return m <= 1 ? 'just now' : m + ' min ago';
    const h = Math.round(m / 60);
    if (h < 24) return h + (h === 1 ? ' hour ago' : ' hours ago');
    const d = Math.round(h / 24);
    return d + (d === 1 ? ' day ago' : ' days ago');
  };

  fetch('/data/sightings.json', { cache: 'no-cache' }).then((r) => r.json()).then(({ sightings }) => {
    sightings.sort((a, b) => b.time.localeCompare(a.time));
    if (!sightings.length) { $('#log').innerHTML = '<p class="empty">No sightings posted yet. Check back soon.</p>'; return; }
    $('#log').innerHTML = sightings.map((s) => `
      <article class="sighting">
        <div class="s-when"><b>${esc(ago(s.time))}</b><span>${esc(when(s.time))}</span></div>
        <div class="s-body">
          <h3>${esc(s.road)}${s.direction ? ' ' + esc(s.direction.toLowerCase()) : ''}${s.place ? ' at ' + esc(s.place) : ''}</h3>
          ${s.units ? `<p class="s-units">${esc(s.units)}</p>` : ''}
          ${s.notes ? `<p>${esc(s.notes)}</p>` : ''}
          ${s.video ? `<p><a href="https://www.youtube.com/watch?v=${esc(s.video)}" target="_blank" rel="noopener">Watch the video</a></p>` : ''}
        </div>
      </article>`).join('');
  });
})();

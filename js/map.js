// Railfan map on the WeatherPower map style (MapLibre). Pins come from town names in
// video titles in data/videos.json, so new uploads show up on their own.
(() => {
  if (!window.maplibregl) return;

  const STYLE = 'https://weatherpower.app/maps/weatherpower/style.json';
  const TOWNS = [
    { name: 'Idabel, OK', re: /\bidabel\b|\blynn (ln|lane)\b/i, at: [-94.8263, 33.8957] },
    { name: 'Garvin, OK', re: /\bgarvin\b/i, at: [-94.9324, 33.9551] },
    { name: 'Millerton, OK', re: /\bmillerton\b/i, at: [-95.0110, 33.9940] },
    { name: 'Valliant, OK', re: /\bvalliant\b/i, at: [-95.0905, 34.0018] },
    { name: 'Fort Towson, OK', re: /\bfort towson\b/i, at: [-95.2861, 34.0251] },
    { name: 'Hugo, OK', re: /\bhugo\b/i, at: [-95.5097, 34.0107] },
    { name: 'Broken Bow, OK', re: /\bbroken ?bow\b/i, at: [-94.7391, 34.0293] },
    { name: 'Haworth, OK', re: /\bhaworth\b/i, at: [-94.6491, 33.8432] },
    { name: 'Durant, OK', re: /\bdurant\b/i, at: [-96.3708, 33.9940] },
    { name: 'Tulsa, OK', re: /\btulsa\b/i, at: [-95.9928, 36.1540] },
    { name: 'De Queen, AR', re: /\bde ?queen\b(?! ?(&|and) ?eastern)/i, at: [-94.3413, 34.0379] },
    { name: 'Horatio, AR', re: /\bhoratio\b/i, at: [-94.3555, 33.9379] },
  ];
  const ROADS = [
    ['KRR', /\bkrr\b|kiamichi/i], ['DQE', /\bdqe\b|de ?queen ?(&|and) ?eastern/i], ['BNSF', /\bbnsf\b/i],
    ['CPKC', /\bcpkc\b/i], ['KCS', /\bkcs\b/i], ['UP', { test: (t) => /\bUP\b/.test(t) || /union pacific/i.test(t) }],
  ];
  const SKIP = /trainz|run ?8|#ohio|\bohio\b/i;

  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const clean = (t) => t.replace(/\s*#\S+/g, '').trim() || t;
  const dur = (s) => { const m = Math.floor(s / 60), x = String(s % 60).padStart(2, '0'); return m >= 60 ? `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}:${x}` : `${m}:${x}`; };
  const day = (iso) => new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

  const map = new maplibregl.Map({
    container: 'railmap', style: STYLE, center: [-94.9, 33.97], zoom: 8.3,
    cooperativeGestures: true, attributionControl: { compact: false },
  });
  map.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'top-left');

  let pins = [];

  function show(town) {
    pins.forEach((p) => p.el.classList.toggle('on', p.town === town));
    document.getElementById('town-name').textContent = town.name;
    document.getElementById('town-roads').textContent =
      `${town.videos.length} video${town.videos.length === 1 ? '' : 's'}` + (town.roads.length ? ' · ' + town.roads.join(', ') : '');
    document.getElementById('town-list').innerHTML = town.videos.map((v) => `
      <button class="card" data-id="${v.id}" data-v="${v.short ? 1 : 0}" data-title="${esc(clean(v.title))}">
        <div class="thumb"><img src="https://i.ytimg.com/vi/${v.id}/mqdefault.jpg" alt="" loading="lazy">${v.seconds ? `<span class="dur">${dur(v.seconds)}</span>` : ''}</div>
        <div><h3>${esc(clean(v.title))}</h3><p>${v.short ? 'Short · ' : ''}${day(v.published)}</p></div>
      </button>`).join('');
  }

  fetch('data/videos.json', { cache: 'no-cache' })
    .then((r) => r.json())
    .then(({ videos }) => {
      const towns = TOWNS.map((t) => {
        const vids = videos.filter((v) => t.re.test(v.title) && !SKIP.test(v.title));
        const text = vids.map((v) => v.title + ' ' + v.tags.join(' ')).join(' ');
        return { ...t, videos: vids, roads: ROADS.filter(([, re]) => re.test(text)).map(([n]) => n) };
      }).filter((t) => t.videos.length);
      if (!towns.length) return;

      pins = towns.map((t) => {
        const size = Math.round(Math.min(40, 22 + t.videos.length * 1.2));
        const el = document.createElement('button');
        el.className = 'pin-wrap';
        el.setAttribute('aria-label', `${t.name}, ${t.videos.length} videos`);
        el.innerHTML = `<span class="pin" style="width:${size}px;height:${size}px">${t.videos.length}</span><span class="pin-label">${esc(t.name)}</span>`;
        el.addEventListener('click', (e) => { e.stopPropagation(); show(t); });
        new maplibregl.Marker({ element: el }).setLngLat(t.at).addTo(map);
        return { el, town: t };
      });

      // Frame Hugo to De Queen; Durant and Tulsa are a drag or zoom-out away.
      const home = towns.filter((t) => t.at[1] < 35 && t.at[0] > -95.6);
      const b = new maplibregl.LngLatBounds();
      (home.length ? home : towns).forEach((t) => b.extend(t.at));
      map.fitBounds(b, { padding: 50, maxZoom: 10, duration: 0 });
      show(towns.reduce((a, c) => (c.videos.length > a.videos.length ? c : a)));
    })
    .catch(() => { document.getElementById('town-name').textContent = 'Map could not load right now.'; });
})();

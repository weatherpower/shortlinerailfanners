// Kiamichi Railroad line guide on the WeatherPower map style.
// Track geometry: data/krr-line.json, from OpenStreetMap (© OpenStreetMap contributors, ODbL).
(() => {
  const { $, esc, card, loadVideos, SIM } = RF;
  if (!window.maplibregl) return;
  const STYLE = 'https://weatherpower.app/maps/weatherpower/style.json';
  const CANDIDATES = [
    ['Madill, OK', -96.7717, 34.0904], ['Durant, OK', -96.3708, 33.9940], ['Calera, OK', -96.4278, 33.9348],
    ['Bokchito, OK', -96.1405, 34.0165], ['Boswell, OK', -95.8697, 34.0265], ['Soper, OK', -95.6914, 34.0329],
    ['Hugo, OK', -95.5097, 34.0107], ['Fort Towson, OK', -95.2861, 34.0251], ['Valliant, OK', -95.0905, 34.0018],
    ['Millerton, OK', -95.0110, 33.9940], ['Garvin, OK', -94.9324, 33.9551], ['Idabel, OK', -94.8263, 33.8957],
    ['Haworth, OK', -94.6491, 33.8432], ['Ashdown, AR', -94.1310, 33.6743], ['Hope, AR', -93.5916, 33.6671],
    ['Antlers, OK', -95.6202, 34.2312], ['Paris, TX', -95.5555, 33.6609],
  ];

  // Distance in km from a point to the nearest stretch of track (flat projection, fine at this scale).
  const near = (pt, lines) => {
    const P = (p) => [(p[0] - pt[0]) * 92.5, (p[1] - pt[1]) * 111.2];
    let best = Infinity;
    for (const l of lines) for (let i = 1; i < l.length; i++) {
      const [ax, ay] = P(l[i - 1]), [bx, by] = P(l[i]);
      const dx = bx - ax, dy = by - ay, len = dx * dx + dy * dy;
      const t = len ? Math.max(0, Math.min(1, -(ax * dx + ay * dy) / len)) : 0;
      best = Math.min(best, Math.hypot(ax + t * dx, ay + t * dy));
    }
    return best;
  };

  const map = new maplibregl.Map({ container: 'krrmap', style: STYLE, center: [-95.2, 33.9], zoom: 7.4, scrollZoom: false, attributionControl: { compact: false } });
  map.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'top-left');

  const mapReady = new Promise((ok) => (map.loaded() ? ok() : map.on('load', ok)));

  // The town list doesn't wait for the map to draw; the track is added once the map is ready.
  Promise.all([fetch('/data/krr-line.json').then((r) => r.json()), loadVideos()]).then(([line, videos]) => {
    mapReady.then(() => {
      map.addSource('krr', { type: 'geojson', data: line, attribution: '© OpenStreetMap contributors' });
      map.addLayer({ id: 'krr-casing', type: 'line', source: 'krr', paint: { 'line-color': '#111', 'line-width': 6 }, layout: { 'line-cap': 'round', 'line-join': 'round' } });
      map.addLayer({ id: 'krr-line', type: 'line', source: 'krr', paint: { 'line-color': ['match', ['get', 'sub'], 'Paris Sub', '#ffc04a', '#f0884a'], 'line-width': 3 }, layout: { 'line-cap': 'round', 'line-join': 'round' } });
    });

    const lines = line.features.map((f) => f.geometry.coordinates);
    const b = new maplibregl.LngLatBounds();
    lines.flat().forEach((p) => b.extend(p));
    map.fitBounds(b, { padding: 40 });

    const towns = CANDIDATES.map(([name, lon, lat]) => {
      const word = name.split(',')[0].replace(/ /g, ' ?');
      const re = new RegExp('\\b' + word + '\\b', 'i');
      return { name, at: [lon, lat], km: near([lon, lat], lines), videos: videos.filter((v) => re.test(v.title) && !SIM.test(v.title)) };
    }).filter((t) => t.km < 3)
      .sort((a, b) => (a.name === 'Paris, TX') - (b.name === 'Paris, TX') || a.at[0] - b.at[0]); // Paris Sub last

    for (const t of towns) {
      const el = document.createElement('button');
      el.className = 'krr-stop' + (t.videos.length ? ' has' : '');
      el.title = t.name;
      el.addEventListener('click', () => pick(t));
      new maplibregl.Marker({ element: el }).setLngLat(t.at).addTo(map);
    }

    $('#stops').innerHTML = towns.map((t, i) => `<li><button data-i="${i}"><b>${esc(t.name)}</b><span>${t.videos.length ? t.videos.length + ' video' + (t.videos.length === 1 ? '' : 's') : 'No videos yet'}</span></button></li>`).join('');
    $('#stops').addEventListener('click', (e) => { const x = e.target.closest('[data-i]'); if (x) pick(towns[+x.dataset.i]); });

    function pick(t) {
      map.flyTo({ center: t.at, zoom: 11 });
      $('#stop-name').textContent = t.name;
      $('#stop-videos').innerHTML = t.videos.length ? t.videos.slice(0, 12).map((v) => card(v)).join('') : '<p class="empty">No videos from here yet.</p>';
      $('#stop-panel').hidden = false;
    }
  });
})();

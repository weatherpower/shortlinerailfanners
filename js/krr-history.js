// Railroad history pages (KRR, DQE/TO&E): map of crossing crashes and derailments from FRA data.
// Settings come from data-* on #incmap; defaults are the KRR page. Track geometry from OpenStreetMap (© OpenStreetMap contributors, ODbL).
(() => {
  if (!window.maplibregl) return;
  const $ = (s) => document.querySelector(s);
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const STYLE = 'https://weatherpower.app/maps/weatherpower/style.json';
  const fmtDate = (d) => new Date(d + 'T12:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  const money = (n) => '$' + Number(n).toLocaleString('en-US');
  const lower = (s) => (s ? s.charAt(0).toLowerCase() + s.slice(1) : '');
  const D = document.getElementById('incmap').dataset;
  const CFG = { inc: D.inc || '/data/krr-incidents.json?v=20261210b', line: D.line || '/data/krr-line.json', rr: D.rr || 'KRR', casing: D.casing || '#381420', track: D.track || '#e9d9bd', tags: D.tags === '1' };
  const rrTag = (p) => (CFG.tags && p.rr ? ' &middot; ' + esc(p.rr === 'TOE' ? 'TO&E' : p.rr) : '');

  const map = new maplibregl.Map({ container: 'incmap', style: STYLE, center: [-95.1, 33.9], zoom: 7.2, scrollZoom: false, attributionControl: { compact: false } });
  map.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'top-left');
  const ready = new Promise((ok) => (map.loaded() ? ok() : map.on('load', ok)));

  function popupHtml(p) {
    if (p.kind === 'crash') {
      const hurt = p.killed ? `${p.killed} killed${p.injured ? ', ' + p.injured + ' hurt' : ''}` : p.injured ? `${p.injured} hurt` : 'No one hurt';
      return `<span class="pop-kind">Crossing crash${rrTag(p)}</span><b>${esc(p.road)}</b>, ${esc(p.town)}, ${esc(p.state)}<br>${fmtDate(p.date)}${p.time ? ', ' + esc(p.time) : ''}<br>`
        + `${esc(p.user === 'Auto' ? 'Car' : (p.user || 'Vehicle'))}${p.action ? ' (' + esc(lower(p.action)) + ')' : ''}<br>`
        + `${p.speed ? 'Train at ' + esc(p.speed) + ' mph. ' : ''}${hurt}.${p.xing ? '<br><span style="color:#777">Crossing ' + esc(p.xing) + '</span>' : ''}${p.approx ? '<br><span style="color:#777">Exact spot not reported; shown at the town.</span>' : ''}`;
    }
    const what = [p.locos ? p.locos + ' locomotive' + (p.locos > 1 ? 's' : '') : '', p.cars ? p.cars + ' car' + (p.cars > 1 ? 's' : '') : ''].filter(Boolean).join(' and ');
    return `<span class="pop-kind">Derailment${rrTag(p)}${p.track && p.track !== 'Main' ? ' &middot; ' + esc(p.track.toLowerCase()) + ' track' : ''}</span><b>${esc(p.town)}, ${esc(p.state)}</b><br>${fmtDate(p.date)}${p.time ? ', ' + esc(p.time) : ''}<br>`
      + `${what ? esc(what) + ' off the rails' : 'Derailment'}${p.speed ? ' at ' + esc(p.speed) + ' mph' : ''}.<br>`
      + `Cause: ${esc(p.cause || 'not given')}<br>Damage: ${money(p.cost)}${p.hazmat ? '<br>Hazmat released from ' + p.hazmat + ' car(s)' : ''}`
      + (p.approx ? '<br><span style="color:#777">Exact spot not reported; shown at the town.</span>' : '');
  }

  Promise.all([fetch(CFG.inc).then((r) => r.json()), fetch(CFG.line).then((r) => r.json())]).then(([inc, line]) => {
    const all = inc.features;
    all.forEach((f, i) => { f.id = i; f.properties.year = +f.properties.date.slice(0, 4); });
    const years = [...new Set(all.map((f) => f.properties.year))].sort();
    const y0 = years[0], y1 = new Date().getFullYear();
    for (let y = y0; y <= y1; y++) { $('#f-from').add(new Option(y, y)); $('#f-to').add(new Option(y, y)); }
    $('#f-from').value = y0; $('#f-to').value = y1;

    const b = new maplibregl.LngLatBounds();
    line.features.forEach((f) => f.geometry.coordinates.forEach((p) => b.extend(p)));
    map.fitBounds(b, { padding: 30, duration: 0 });

    const current = () => {
      const from = +$('#f-from').value, to = +$('#f-to').value;
      const kinds = [$('#f-crash').checked && 'crash', $('#f-derail').checked && 'derail'].filter(Boolean);
      return all.filter((f) => kinds.includes(f.properties.kind) && f.properties.year >= Math.min(from, to) && f.properties.year <= Math.max(from, to));
    };

    function fly(f) {
      map.flyTo({ center: f.geometry.coordinates, zoom: 12 });
      new maplibregl.Popup({ maxWidth: '280px' }).setLngLat(f.geometry.coordinates).setHTML(popupHtml(f.properties)).addTo(map);
      document.getElementById('incmap').scrollIntoView({ behavior: 'smooth', block: 'center' });
    }

    function render() {
      const list = current();
      const crashes = list.filter((f) => f.properties.kind === 'crash'), derails = list.filter((f) => f.properties.kind === 'derail');
      const killed = crashes.reduce((s, f) => s + f.properties.killed, 0), hurt = crashes.reduce((s, f) => s + f.properties.injured, 0);
      const from = Math.min(+$('#f-from').value, +$('#f-to').value), to = Math.max(+$('#f-from').value, +$('#f-to').value);
      $('#map-sum').textContent = `From ${from} to ${to}, the FRA has ${crashes.length} crash${crashes.length === 1 ? '' : 'es'} at ${CFG.rr} crossings`
        + (crashes.length ? ` (${hurt} people hurt${killed ? ', ' + killed + ' killed' : ''})` : '') + ` and ${derails.length} ${CFG.rr} derailment${derails.length === 1 ? '' : 's'}.`;

      const src = map.getSource && map.getSource('inc');
      if (src) src.setData({ type: 'FeatureCollection', features: list });

      // crossings hit more than once
      const by = {};
      crashes.forEach((f) => (by[f.properties.xing || f.properties.road + '|' + f.properties.town] ??= []).push(f));
      const worst = Object.values(by).filter((a) => a.length > 1).sort((a, b) => b.length - a.length).slice(0, 8);
      $('#worst').innerHTML = worst.length ? worst.map((a, i) => `<li><button data-w="${i}">${esc(a[0].properties.road)}, ${esc(a[0].properties.town)}</button> <span>${a.length} crashes</span></li>`).join('') : '<li>None hit more than once in these years.</li>';
      $('#worst').onclick = (e) => { const x = e.target.closest('[data-w]'); if (x) fly(worst[+x.dataset.w].at(-1)); };

      const recent = list.slice().sort((a, b) => b.properties.date.localeCompare(a.properties.date)).slice(0, 6);
      $('#recent').innerHTML = recent.map((f, i) => `<li><button data-r="${i}">${f.properties.kind === 'crash' ? 'Crash, ' + esc(f.properties.road) : 'Derailment, ' + esc(f.properties.town)}</button> <span>${fmtDate(f.properties.date)}</span></li>`).join('');
      $('#recent').onclick = (e) => { const x = e.target.closest('[data-r]'); if (x) fly(recent[+x.dataset.r]); };
    }

    ready.then(() => {
      map.resize();
      map.fitBounds(b, { padding: 30, duration: 0 });
      map.addSource('krr', { type: 'geojson', data: line, attribution: '© OpenStreetMap contributors' });
      map.addLayer({ id: 'krr-casing', type: 'line', source: 'krr', paint: { 'line-color': CFG.casing, 'line-width': 6 }, layout: { 'line-cap': 'round', 'line-join': 'round' } });
      map.addLayer({ id: 'krr-line', type: 'line', source: 'krr', paint: { 'line-color': CFG.track, 'line-width': 2.5 }, layout: { 'line-cap': 'round', 'line-join': 'round' } });
      map.addSource('inc', { type: 'geojson', data: { type: 'FeatureCollection', features: current() }, attribution: 'FRA' });
      map.addLayer({ id: 'inc', type: 'circle', source: 'inc', paint: {
        'circle-color': ['match', ['get', 'kind'], 'crash', '#d7263d', '#f2a516'],
        'circle-radius': ['interpolate', ['linear'], ['zoom'], 6, 4.5, 12, 8],
        'circle-stroke-color': '#fff', 'circle-stroke-width': 1.5, 'circle-opacity': ['case', ['==', ['get', 'approx'], true], 0.7, 0.95] } });
      map.on('click', 'inc', (e) => {
        const fs = e.features.slice(0, 4);
        new maplibregl.Popup({ maxWidth: '280px' }).setLngLat(e.lngLat)
          .setHTML(fs.map((f) => popupHtml(f.properties)).join('<hr style="border:0;border-top:1px solid #ddd;margin:8px 0">')
            + (e.features.length > 4 ? `<br><i>${e.features.length - 4} more here, zoom in.</i>` : '')).addTo(map);
      });
      map.on('mouseenter', 'inc', () => (map.getCanvas().style.cursor = 'pointer'));
      map.on('mouseleave', 'inc', () => (map.getCanvas().style.cursor = ''));
      render();
    });

    ['#f-crash', '#f-derail', '#f-from', '#f-to'].forEach((s) => $(s).addEventListener('change', render));
    render();
  });
})();

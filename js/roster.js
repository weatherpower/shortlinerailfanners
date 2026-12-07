// Locomotive roster: every unit number found in video titles, descriptions and tags
// (data/videos.json "units"), plus a spotting checklist saved in the visitor's browser.
(() => {
  const { $, esc, card, day, loadVideos } = RF;
  const KEY = 'slr-caught';
  const NAMES = { KRR: 'Kiamichi Railroad', BNSF: 'BNSF', CPKC: 'CPKC', KCS: 'Kansas City Southern', KCSM: 'KCS de México', UP: 'Union Pacific', DQE: 'De Queen & Eastern', TOE: 'Texas, Oklahoma & Eastern', CP: 'Canadian Pacific', NS: 'Norfolk Southern', CSX: 'CSX', CN: 'Canadian National', GMTX: 'GATX/GMTX lease', SLWC: 'Stillwater Central', MRL: 'Montana Rail Link', AMTK: 'Amtrak' };
  // Units someone else caught on film. Shown with their credit.
  const CREDIT = { 'BNSF 4704': 'Caught by my cousin MP (@marshallprice4307)' };
  let caught = new Set();
  try { caught = new Set(JSON.parse(localStorage.getItem(KEY) || '[]')); } catch {}
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify([...caught])); } catch {} };

  let units = [], road = 'All', open = null;

  function render() {
    const list = units.filter((u) => road === 'All' || u.mark === road);
    $('#count').textContent = `${caught.size ? [...caught].filter((k) => units.some((u) => u.key === k)).length : 0} of ${units.length} caught`;
    $('#units').innerHTML = list.map((u) => `
      <div class="unit${caught.has(u.key) ? ' got' : ''}${open === u.key ? ' open' : ''}" data-key="${esc(u.key)}">
        <button class="unit-head" data-toggle="${esc(u.key)}" aria-expanded="${open === u.key}">
          <img src="https://i.ytimg.com/vi/${u.videos[0].id}/mqdefault.jpg" alt="" loading="lazy">
          <span class="unit-no"><small>${esc(u.mark)}</small>${esc(u.num)}</span>
          <span class="unit-meta">${CREDIT[u.key] ? `<em class="credit">${esc(CREDIT[u.key])}</em><br>` : ''}${u.videos.length} video${u.videos.length === 1 ? '' : 's'}<br>Last seen ${day(u.videos[0].published)}${u.videos.length > 1 ? `<br>First seen ${day(u.videos[u.videos.length - 1].published)}` : ''}</span>
        </button>
        <label class="catch"><input type="checkbox" data-catch="${esc(u.key)}"${caught.has(u.key) ? ' checked' : ''}> I've caught it</label>
        ${open === u.key ? `<div class="unit-videos grid">${u.videos.map((v) => card(v)).join('')}</div>` : ''}
      </div>`).join('');
  }

  function tabs() {
    const marks = ['All', ...new Set(units.map((u) => u.mark))];
    $('#roads').innerHTML = marks.map((m) => `<button data-road="${esc(m)}" aria-pressed="${m === road}">${m === 'All' ? 'All' : esc(NAMES[m] || m)}</button>`).join('');
  }

  document.addEventListener('click', (e) => {
    const t = e.target.closest('[data-toggle]');
    if (t) { open = open === t.dataset.toggle ? null : t.dataset.toggle; render(); return; }
    const r = e.target.closest('[data-road]');
    if (r) { road = r.dataset.road; tabs(); render(); }
  });
  document.addEventListener('change', (e) => {
    const k = e.target.dataset.catch;
    if (!k) return;
    e.target.checked ? caught.add(k) : caught.delete(k);
    save(); render();
  });
  $('#reset').addEventListener('click', () => { if (confirm('Clear your checklist?')) { caught.clear(); save(); render(); } });

  loadVideos().then((videos) => {
    const m = new Map();
    for (const v of videos) for (const k of v.units || []) {
      if (!m.has(k)) m.set(k, []);
      m.get(k).push(v);
    }
    units = [...m].map(([key, vids]) => { const [mark, num] = key.split(' '); return { key, mark, num, videos: vids }; })
      .sort((a, b) => b.videos.length - a.videos.length || (a.mark === 'KRR' ? -1 : 0) - (b.mark === 'KRR' ? -1 : 0) || a.key.localeCompare(b.key));
    tabs(); render();
  });
})();

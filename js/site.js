(() => {
  const $ = (s) => document.querySelector(s);
  const CHANNEL = 'https://www.youtube.com/@shortlinerailfanners';
  const PAGE = 12;

  const ROADS = [
    { key: 'all', label: 'All' },
    { key: 'krr', label: 'Kiamichi', re: /\bkrr\b|kiamichi/i },
    { key: 'bnsf', label: 'BNSF', re: /\bbnsf\b/i },
    { key: 'cpkc', label: 'CPKC', re: /\bcpkc\b|\bkcs\b|kansas city southern/i },
    { key: 'up', label: 'Union Pacific', re: { test: (t) => /\bUP\b/.test(t) || /union pacific/i.test(t) } },
    { key: 'dqe', label: 'De Queen & Eastern', re: /\bdqe\b|de ?queen ?(&|and) ?eastern/i },
    { key: 'trainz', label: 'Trainz', re: /trainz/i },
    { key: 'live', label: 'Live streams', test: (v) => v.stream },
  ];

  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const num = (n) => n >= 1e6 ? (n / 1e6).toFixed(n >= 1e7 ? 0 : 1).replace(/\.0$/, '') + 'M'
    : n >= 1e3 ? (n / 1e3).toFixed(n >= 1e4 ? 0 : 1).replace(/\.0$/, '') + 'K' : String(n);
  const dur = (s) => {
    const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, x = String(s % 60).padStart(2, '0');
    return h ? `${h}:${String(m).padStart(2, '0')}:${x}` : `${m}:${x}`;
  };
  const ago = (iso) => {
    const d = (Date.now() - new Date(iso)) / 864e5;
    if (d < 1) return 'today';
    if (d < 2) return 'yesterday';
    if (d < 31) return `${Math.floor(d)} days ago`;
    if (d < 365) { const m = Math.floor(d / 30.4); return m === 1 ? '1 month ago' : `${m} months ago`; }
    const y = Math.floor(d / 365); return y === 1 ? '1 year ago' : `${y} years ago`;
  };
  const date = (iso) => new Date(iso).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
  const thumb = (id, q = 'hqdefault') => `https://i.ytimg.com/vi/${id}/${q}.jpg`;
  const embed = (id) => `<iframe src="https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0" title="YouTube video" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe>`;
  const cleanTitle = (t) => t.replace(/\s*#\S+/g, '').trim() || t;

  let all = [], longs = [], road = 'all', shown = PAGE;

  const card = (v, vertical) => `
    <button class="card" data-id="${v.id}" data-v="${vertical ? 1 : 0}" data-title="${esc(cleanTitle(v.title))}">
      <div class="thumb">
        <img src="${thumb(v.id, vertical ? 'hqdefault' : 'mqdefault')}" alt="" loading="lazy">
        ${v.live ? '<span class="dur live">LIVE</span>' : v.seconds ? `<span class="dur">${dur(v.seconds)}</span>` : ''}
      </div>
      <h3>${esc(cleanTitle(v.title))}</h3>
      <p>${num(v.views)} views &middot; ${ago(v.published)}</p>
    </button>`;

  function renderLatest(v) {
    $('#latest-title').textContent = cleanTitle(v.title);
    $('#latest-meta').textContent = (v.live ? 'Live now' : 'Newest video, ' + date(v.published)) + ` · ${num(v.views)} views`;
    $('#latest-desc').textContent = v.description.split('\n').filter(Boolean).slice(0, 3).join('\n');
    $('#latest-link').href = `https://www.youtube.com/watch?v=${v.id}`;
    const p = $('#latest-player');
    p.innerHTML = embed(v.id).replace('autoplay=1&', '');
  }

  function filtered() {
    const r = ROADS.find((x) => x.key === road);
    const q = $('#q').value.trim().toLowerCase();
    const words = q.split(/\s+/).filter(Boolean);
    const pool = q ? all : longs;
    return pool.filter((v) => {
      const hay = (v.title + ' ' + v.tags.join(' ') + ' ' + v.description).toLowerCase();
      if (r.re && !r.re.test(v.title + ' ' + v.tags.join(' '))) return false;
      if (r.test && !r.test(v)) return false;
      return words.every((w) => hay.includes(w));
    });
  }

  function renderGrid() {
    const list = filtered();
    $('#grid').innerHTML = list.slice(0, shown).map((v) => card(v, false)).join('');
    $('#empty').hidden = list.length > 0;
    $('#more').hidden = list.length <= shown;
  }

  function renderChips() {
    $('#chips').innerHTML = ROADS.map((r) => {
      const n = r.key === 'all' ? longs.length : longs.filter((v) => (r.re ? r.re.test(v.title + ' ' + v.tags.join(' ')) : r.test(v))).length;
      if (r.key !== 'all' && !n) return '';
      return `<button data-road="${r.key}" aria-pressed="${r.key === road}">${r.label}</button>`;
    }).join('');
  }

  function openViewer(id, title, vertical) {
    const d = $('#viewer');
    d.classList.toggle('vertical', vertical);
    $('#viewer-frame').innerHTML = embed(id);
    $('#viewer-title').textContent = title;
    $('#viewer-link').href = vertical ? `https://www.youtube.com/shorts/${id}` : `https://www.youtube.com/watch?v=${id}`;
    d.showModal();
  }
  function closeViewer() { $('#viewer').close(); }

  document.addEventListener('click', (e) => {
    const c = e.target.closest('.card');
    if (c) return openViewer(c.dataset.id, c.dataset.title, c.dataset.v === '1');
    const chip = e.target.closest('[data-road]');
    if (chip) { road = chip.dataset.road; shown = PAGE; renderChips(); renderGrid(); }
  });
  $('#more').onclick = () => { shown += PAGE; renderGrid(); };
  $('#q').addEventListener('input', () => { shown = PAGE; renderGrid(); });
  $('#viewer-close').onclick = closeViewer;
  $('#viewer').addEventListener('click', (e) => { if (e.target.id === 'viewer') closeViewer(); });
  $('#viewer').addEventListener('close', () => { $('#viewer-frame').innerHTML = ''; });

  fetch('data/videos.json', { cache: 'no-cache' })
    .then((r) => r.json())
    .then((data) => {
      all = data.videos;
      longs = all.filter((v) => !v.short);
      const yr = document.getElementById('year'); if (yr) yr.textContent = new Date().getFullYear();
      const live = all.find((v) => v.live);
      renderLatest(live || longs[0] || all[0]);
      $('#shorts-row').innerHTML = all.filter((v) => v.short).slice(0, 16).map((v) => card(v, true)).join('');
      renderChips();
      renderGrid();
    })
    .catch(() => {
      $('#latest-title').textContent = 'Videos could not load right now.';
      $('#latest-desc').innerHTML = `Watch everything on <a href="${CHANNEL}">YouTube</a>.`;
    });
})();

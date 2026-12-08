// 2026 Wrapped: story slides built from /data/videos.json, so the numbers keep up until the year ends.
(() => {
  const YEAR = '2026';
  const MILESTONE = { date: 'September 26, 2026', subs: 3000, match: /3,?000 subscribers/i };
  const BEST = /rare cch/i;                       // best catch of the year, picked by hand
  const NOT_TRAIN = /pizza|police|\bmom\b|in loving memory|trainz|run ?8/i;
  const SKIP_STATS = /in loving memory/i;
  const HORN = /\bhorns?\b|salute|\bk5la\b|\bnathan\b|\bleslie\b/i;
  const PLACES = ['Garvin', 'Millerton', 'Durant', 'De Queen', 'Tulsa', 'Idabel', 'Hugo', 'Valliant', 'Broken Bow', 'Ashdown', 'Fort Towson', 'Antlers', 'Paris'];
  const ROADS = { KRR: 'Kiamichi Railroad', CPKC: 'CPKC', KCS: 'Kansas City Southern', UP: 'Union Pacific', BNSF: 'BNSF', CN: 'CN', CCH: 'CCH' };
  const SLIDE_MS = 7000;

  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const clean = (t) => t.replace(/\s*#\S+/g, '').trim();
  const n = (x) => x.toLocaleString('en-US');
  const day = (iso) => new Date(iso).toLocaleDateString('en-US', { month: 'long', day: 'numeric' });
  const vid = (v, extra = '', caption = true) => `<a class="vid up d2" href="https://www.youtube.com/watch?v=${v.id}" target="_blank" rel="noopener"><img src="https://i.ytimg.com/vi/${v.id}/mqdefault.jpg" alt="">${caption ? `<span>${esc(clean(v.title))}${extra}</span>` : ''}</a>`;

  fetch('/data/videos.json', { cache: 'no-cache' }).then((r) => r.json()).then(({ videos, channel }) => {
    const all = videos.filter((v) => v.published.startsWith(YEAR));
    const year = all.filter((v) => !SKIP_STATS.test(v.title));
    const shorts = year.filter((v) => v.short).length;
    const views = year.reduce((a, v) => a + v.views, 0);
    const minutes = Math.round(year.reduce((a, v) => a + v.seconds, 0) / 60);
    const byViews = [...year].sort((a, b) => b.views - a.views);
    const top = byViews[0];
    const trains = byViews.filter((v) => !NOT_TRAIN.test(v.title));
    const topTrain = trains[0];
    const first = [...year].sort((a, b) => a.published.localeCompare(b.published))[0];
    const longest = [...year].sort((a, b) => b.seconds - a.seconds)[0];
    const horns = year.filter((v) => HORN.test(v.title) && !NOT_TRAIN.test(v.title));
    const hornViews = horns.reduce((a, v) => a + v.views, 0);
    const best = year.find((v) => BEST.test(v.title));
    const firstCpkc = year.find((v) => /first cpkc unit ever/i.test(v.title));
    const milestone =year.find((v) => MILESTONE.match.test(v.title));

    // Units and railroads
    const unitCount = new Map();
    year.forEach((v) => (v.units || []).forEach((u) => unitCount.set(u, (unitCount.get(u) || 0) + 1)));
    const units = [...unitCount.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
    const roadCount = new Map();
    units.forEach(([u]) => { const r = u.split(' ')[0]; roadCount.set(r, (roadCount.get(r) || 0) + 1); });
    const roads = [...roadCount.entries()].sort((a, b) => b[1] - a[1]);

    // Spots
    const spots = PLACES.map((p) => [p, year.filter((v) => (v.title + ' ' + v.description).includes(p)).length]).filter((x) => x[1]).sort((a, b) => b[1] - a[1]);

    const S = [];
    S.push(['c-intro', `
      <p class="k up">Shortline Railfanners</p>
      <h1 class="pop d1" style="font-size:64px">2026<br>Wrapped</h1>
      <p class="up d2">The year in railfanning. And the year we hit 3K.</p>
      <p class="hint">Tap to start</p>`]);

    S.push(['c-black', `
      <p class="k up">It started ${day(first.published)}</p>
      <p class="up d1">This year I put out</p>
      <p class="big pop d2">${year.length}</p>
      <h2 class="up d3">videos</h2>
      <p class="up d4">${shorts} Shorts and ${year.length - shorts} full videos. ${n(minutes)} minutes of trains, give or take.</p>`]);

    S.push(['c-blue', `
      <p class="k up">You showed up</p>
      <p class="up d1">2026 videos were watched</p>
      <p class="big pop d2" style="font-size:78px">${n(views)}</p>
      <h2 class="up d3">times</h2>
      <p class="up d4">The whole channel is at ${n(channel.views)} views all time.</p>`]);

    if (top && topTrain && top.id !== topTrain.id) {
      S.push(['c-yellow', `
        <p class="k up">Biggest hit of the year</p>
        <h1 class="pop d1">It wasn't even a train.</h1>
        ${vid(top, ` · ${n(top.views)} views`)}
        <p class="up d3">${n(top.views)} views. The trains will get there.</p>`]);
    }

    S.push(['c-red', `
      <p class="k up">Top train video</p>
      <h2 class="up d1">${esc(clean(topTrain.title))}</h2>
      ${vid(topTrain, '', false)}
      <p class="big pop d3" style="font-size:64px">${n(topTrain.views)}</p>
      <p class="up d4">views</p>`]);

    if (spots.length) {
      S.push(['c-green', `
        <p class="k up">Spot of the year</p>
        <h1 class="pop d1" style="font-size:56px">${esc(spots[0][0])}</h1>
        <p class="up d2">Showed up in ${spots[0][1]} videos. Nowhere else came close.</p>
        <ol class="list up d3">${spots.slice(0, 5).map(([p, c]) => `<li>${esc(p)}<em>${c} video${c > 1 ? 's' : ''}</em></li>`).join('')}</ol>`]);
    }

    if (units.length) {
      const [topUnit, times] = units[0];
      S.push(['c-orange', `
        <p class="k up">Units caught</p>
        <p class="big pop d1">${units.length}</p>
        <h2 class="up d2">locomotives named on camera</h2>
        ${times > 1 ? `<p class="up d3">Most caught: <b>${esc(topUnit)}</b>, ${times} times.</p>` : ''}
        <div class="chips up d3">${units.map(([u]) => `<span>${esc(u)}</span>`).join('')}</div>`]);

      S.push(['c-black', `
        <p class="k up">Most-caught railroad</p>
        <h1 class="pop d1" style="font-size:60px">${esc(ROADS[roads[0][0]] || roads[0][0])}</h1>
        <ol class="list up d2">${roads.map(([r, c]) => `<li>${esc(ROADS[r] || r)}<em>${c} unit${c > 1 ? 's' : ''}</em></li>`).join('')}</ol>
        ${firstCpkc ? `<p class="up d3" style="margin-top:12px">${day(firstCpkc.published)}: my first CPKC unit ever.</p>` : ''}`]);
    }

    S.push(['c-cream', `
      <p class="k up">Horn count</p>
      <p class="big pop d1">${horns.length}</p>
      <h2 class="up d2">horn salute${horns.length === 1 ? '' : 's'} on camera</h2>
      ${horns[0] ? vid(horns[0]) : ''}
      <p class="up d4">${n(hornViews)} people heard ${horns.length === 1 ? 'it' : 'them'}.</p>`]);

    if (best) {
      S.push(['c-green', `
        <p class="k up">Best catch of 2026</p>
        <h1 class="pop d1">A rare one on the KRR.</h1>
        ${vid(best)}
        <p class="up d3">${day(best.published)}. Not something you see every day.</p>`]);
    }

    S.push(['c-intro', `
      <p class="k up">${MILESTONE.date}</p>
      <p class="up d1">2026 is the year we hit</p>
      <p class="big huge pop d2">3K</p>
      <h2 class="up d3">subscribers</h2>
      <p class="up d4">Now at ${n(channel.subscribers)}. Thank you for every single one.</p>
      ${milestone ? `<a class="btn up d4" href="https://www.youtube.com/watch?v=${milestone.id}" target="_blank" rel="noopener">Watch the time capsule</a>` : ''}`]);

    S.push(['c-blue', `
      <p class="k up">Longest video of the year</p>
      <h2 class="up d1">${esc(clean(longest.title))}</h2>
      ${vid(longest, '', false)}
      <p class="big pop d3" style="font-size:64px">${Math.round(longest.seconds / 60)} min</p>`]);

    S.push(['summary', `
      <div class="sumcard pop">
        <div class="t">Shortline Railfanners · 2026 Wrapped</div>
        <div class="grid">
          <div><b>${year.length}</b><span>videos</span></div>
          <div><b>${n(views)}</b><span>views</span></div>
          <div><b>${units.length}</b><span>units caught</span></div>
          <div><b>${horns.length}</b><span>horn salute${horns.length === 1 ? '' : 's'}</span></div>
          ${spots.length ? `<div class="w"><b>${esc(spots[0][0])}</b><span>spot of the year</span></div>` : ''}
          ${roads.length ? `<div class="w"><b>${esc(ROADS[roads[0][0]] || roads[0][0])}</b><span>most-caught railroad</span></div>` : ''}
          <div class="w"><b>3,000 subscribers</b><span>${MILESTONE.date}</span></div>
        </div>
      </div>
      <p class="up d1" style="margin-top:18px;text-align:center">See you trackside in 2027.</p>
      <div style="text-align:center">
        <a class="btn up d2" href="https://www.youtube.com/@shortlinerailfanners?sub_confirmation=1" target="_blank" rel="noopener">Subscribe</a>
        <button class="btn ghost up d2" id="share">Share</button>
      </div>
      <div style="text-align:center"><button class="btn ghost up d3" id="again" style="margin-left:0">Watch again</button></div>
      <div style="text-align:center"><a class="btn up d4" href="/">&larr; Back to Shortline Railfanners</a></div>`]);

    build(S);
  });

  function build(S) {
    const slides = document.getElementById('slides');
    const bars = document.getElementById('bars');
    slides.innerHTML = S.map(([c, h], i) => `<section class="slide ${c}" data-i="${i}">${h}</section>`).join('');
    bars.innerHTML = S.map(() => '<i><b></b></i>').join('');
    const els = [...slides.children], barEls = [...bars.children];
    let i = 0, start = 0, elapsed = 0, paused = false, raf;

    const show = (k) => {
      i = Math.max(0, Math.min(S.length - 1, k));
      els.forEach((e, j) => e.classList.toggle('on', j === i));
      barEls.forEach((b, j) => { b.classList.toggle('done', j < i); b.firstChild.style.width = j < i ? '100%' : '0'; });
      // dark text slides get dark bars
      const dark = /c-intro|c-yellow|c-cream/.test(els[i].className);
      document.getElementById('story').style.color = dark ? '#111' : '#fff';
      bars.style.filter = dark ? 'invert(1)' : '';
      elapsed = 0; start = performance.now();
    };
    const tick = (t) => {
      if (!paused && i < S.length - 1) {
        const p = Math.min(1, (elapsed + t - start) / SLIDE_MS);
        barEls[i].firstChild.style.width = p * 100 + '%';
        if (p >= 1) show(i + 1);
      } else if (i === S.length - 1) barEls[i].firstChild.style.width = '100%';
      raf = requestAnimationFrame(tick);
    };
    const pauseBtn = document.getElementById('pause');
    const setPaused = (p) => {
      if (p === paused) return;
      if (p) elapsed += performance.now() - start; else start = performance.now();
      paused = p; pauseBtn.textContent = p ? 'Play' : 'Pause';
    };

    document.getElementById('next').addEventListener('click', () => show(i + 1));
    document.getElementById('prev').addEventListener('click', () => show(i - 1));
    pauseBtn.addEventListener('click', () => setPaused(!paused));
    document.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight' || e.key === ' ') { e.preventDefault(); show(i + 1); }
      if (e.key === 'ArrowLeft') show(i - 1);
    });
    document.addEventListener('visibilitychange', () => setPaused(document.hidden));
    slides.addEventListener('click', async (e) => {
      if (e.target.id === 'again') show(0);
      if (e.target.id === 'share') {
        const data = { title: 'Shortline Railfanners 2026 Wrapped', url: location.href };
        if (navigator.share) { try { await navigator.share(data); } catch (_) {} }
        else { await navigator.clipboard.writeText(location.href); e.target.textContent = 'Link copied'; }
      }
    });
    // links and buttons inside slides sit above the tap zones
    els.forEach((el) => el.querySelectorAll('a, button').forEach((a) => { a.style.position = 'relative'; a.style.zIndex = 6; }));
    show(0);
    raf = requestAnimationFrame(tick);
  }
})();

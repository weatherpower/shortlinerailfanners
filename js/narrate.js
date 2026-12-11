// Narration player for article pages. Audio comes from scripts/narrate.py (audio/<page>/narration.json).
// It reads the same blocks the script rendered, highlights the one being read and keeps it in view.
(() => {
  const SEL = 'article h2:not([data-nosay]), article h3:not([data-nosay]), article p:not([data-nosay]), #map > h2, #map > p';
  const page = location.pathname.split('/').filter(Boolean)[0];
  if (!page) return;
  const base = `/audio/${page}/`;
  const KEY = 'slr-narrate-' + page;
  const blocks = [...document.querySelectorAll(SEL)].filter((el) => el.textContent.trim());
  const $ = (s, r = document) => r.querySelector(s);
  const fmt = (s) => { s = Math.max(0, Math.round(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
  const SPEEDS = [1, 1.15, 1.3, 1.5, 0.85];
  const VER = (document.currentScript && document.currentScript.src.split('v=')[1]) || '1';

  fetch(base + 'narration.json?v=' + VER).then((r) => (r.ok ? r.json() : null)).then((man) => {
    if (!man || man.count !== blocks.length) return; // page text changed since the audio was made
    const saved = JSON.parse(localStorage.getItem(KEY) || '{}');
    let voice = man.voices[saved.voice] ? saved.voice : Object.keys(man.voices)[0];
    let speed = SPEEDS.includes(saved.speed) ? saved.speed : 1;
    let idx = 0, playing = false, opened = false, gapTimer = 0, userScrollAt = 0;
    const clips = () => man.voices[voice].clips;
    const total = () => man.voices[voice].total;
    const before = (i) => clips().slice(0, i).reduce((s, c) => s + c.dur, 0);

    const audio = new Audio(); audio.preload = 'auto';
    const next = new Audio(); next.preload = 'auto';
    const src = (i) => base + voice + '/' + clips()[i].file;

    // Listen button under the page intro
    const intro = $('.hero-text') || $('article');
    const btn = document.createElement('button');
    btn.type = 'button'; btn.className = 'say-start';
    const label = () => {
      const resume = saved.idx > 0 && saved.idx < blocks.length;
      btn.innerHTML = `<span class="say-ico" aria-hidden="true">&#9654;</span> ${resume ? 'Resume listening' : 'Listen to this page'} <span class="say-len">${Math.round(total() / 60)} min</span>`;
    };
    label();
    intro.appendChild(btn);

    // play from a heading
    blocks.forEach((el, i) => {
      if (el.tagName !== 'H2' || el.closest('#map')) return;
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'say-here'; b.title = 'Listen from here'; b.setAttribute('aria-label', 'Listen from here: ' + el.textContent.trim());
      b.innerHTML = '&#9654;';
      const prev = blocks[i - 1];
      const start = prev && prev.classList.contains('year') && prev.nextElementSibling === el ? i - 1 : i;
      b.onclick = () => go(start, true);
      el.appendChild(b);
    });

    // bottom bar
    const bar = document.createElement('div');
    bar.className = 'say-bar'; bar.hidden = true; bar.setAttribute('role', 'region'); bar.setAttribute('aria-label', 'Narration player');
    bar.innerHTML = `
      <div class="say-in">
        <div class="say-btns">
          <button type="button" class="say-prev" aria-label="Back one paragraph">&#9198;</button>
          <button type="button" class="say-play" aria-label="Play">&#9654;</button>
          <button type="button" class="say-next" aria-label="Next paragraph">&#9197;</button>
        </div>
        <div class="say-mid">
          <div class="say-now" aria-live="polite"></div>
          <div class="say-track" role="slider" tabindex="0" aria-label="Position" aria-valuemin="0"><div class="say-fill"></div></div>
          <div class="say-time"><span class="say-t0">0:00</span><span class="say-t1"></span></div>
        </div>
        <div class="say-opts">
          <button type="button" class="say-speed" aria-label="Playback speed"></button>
          <select class="say-voice" aria-label="Voice">${Object.entries(man.voices).map(([k, v]) => `<option value="${k}">${v.label}</option>`).join('')}</select>
          <button type="button" class="say-close" aria-label="Close player">&#10005;</button>
        </div>
      </div>`;
    document.body.appendChild(bar);
    const ui = { play: $('.say-play', bar), now: $('.say-now', bar), track: $('.say-track', bar), fill: $('.say-fill', bar), t0: $('.say-t0', bar), t1: $('.say-t1', bar), speed: $('.say-speed', bar), voice: $('.say-voice', bar) };
    ui.voice.value = voice;

    // section ticks on the progress bar
    function ticks() {
      ui.track.querySelectorAll('.say-tick').forEach((t) => t.remove());
      blocks.forEach((el, i) => {
        if (el.tagName !== 'H2' || i === 0) return;
        const t = document.createElement('i'); t.className = 'say-tick'; t.style.left = (before(i) / total() * 100) + '%';
        ui.track.appendChild(t);
      });
      ui.t1.textContent = fmt(total() / speed);
      ui.track.setAttribute('aria-valuemax', Math.round(total()));
    }

    function section(i) {
      for (let j = i; j >= 0; j--) if (blocks[j].tagName === 'H2') return blocks[j].textContent.replace('▶', '').trim();
      return document.title.split('|')[0].trim();
    }

    function highlight() {
      blocks.forEach((el, i) => el.classList.toggle('say-on', i === idx && opened));
      ui.now.textContent = section(idx);
      if (playing && Date.now() - userScrollAt > 6000) {
        const r = blocks[idx].getBoundingClientRect();
        if (r.top < 70 || r.bottom > innerHeight - 110) blocks[idx].scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
      if ('mediaSession' in navigator) {
        navigator.mediaSession.metadata = new MediaMetadata({ title: section(idx), artist: 'Shortline Railfanners', album: document.title.split('|')[0].trim(),
          artwork: [{ src: '/img/icon-180.png', sizes: '180x180', type: 'image/png' }] });
      }
    }

    function save() { localStorage.setItem(KEY, JSON.stringify({ voice, speed, idx, t: audio.currentTime || 0 })); }

    function progress() {
      const t = before(idx) + (audio.currentTime || 0);
      ui.fill.style.width = (t / total() * 100) + '%';
      ui.t0.textContent = fmt(t / speed);
      ui.track.setAttribute('aria-valuenow', Math.round(t));
    }

    function setPlaying(p) {
      playing = p;
      ui.play.innerHTML = p ? '&#10074;&#10074;' : '&#9654;';
      ui.play.setAttribute('aria-label', p ? 'Pause' : 'Play');
      bar.classList.toggle('is-playing', p);
      btn.innerHTML = p ? `<span class="say-ico" aria-hidden="true">&#10074;&#10074;</span> Pause` : `<span class="say-ico" aria-hidden="true">&#9654;</span> Keep listening <span class="say-len">${fmt((total() - before(idx) - (audio.currentTime || 0)) / speed)} left</span>`;
      if ('mediaSession' in navigator) navigator.mediaSession.playbackState = p ? 'playing' : 'paused';
    }

    function open() {
      if (opened) return;
      opened = true; bar.hidden = false; document.body.classList.add('say-open');
      ticks();
    }

    function go(i, play, at = 0) {
      clearTimeout(gapTimer);
      idx = Math.max(0, Math.min(blocks.length - 1, i));
      open();
      audio.src = src(idx); audio.playbackRate = speed;
      if (at) audio.addEventListener('loadedmetadata', () => { audio.currentTime = at; }, { once: true });
      if (idx + 1 < blocks.length) next.src = src(idx + 1);
      highlight(); progress();
      if (play) { audio.play().then(() => setPlaying(true)).catch(() => setPlaying(false)); }
      save();
    }

    function toggle() {
      if (!opened) return go(saved.idx > 0 && saved.idx < blocks.length ? saved.idx : 0, true, saved.t || 0);
      if (playing) { audio.pause(); clearTimeout(gapTimer); setPlaying(false); save(); }
      else if (!audio.src) go(idx, true);
      else { audio.playbackRate = speed; audio.play().then(() => setPlaying(true)); }
    }

    audio.addEventListener('timeupdate', progress);
    audio.addEventListener('ended', () => {
      if (idx + 1 >= blocks.length) { setPlaying(false); blocks[idx].classList.remove('say-on'); localStorage.removeItem(KEY); saved.idx = 0; label(); ui.fill.style.width = '100%'; return; }
      const head = /^H[23]$/.test(blocks[idx].tagName) || blocks[idx].classList.contains('year');
      gapTimer = setTimeout(() => go(idx + 1, true), (head ? 450 : 300) / speed);
    });
    audio.addEventListener('pause', () => { if (!audio.ended && playing && audio.currentTime < audio.duration) setPlaying(false); });

    btn.onclick = () => (opened ? toggle() : go(saved.idx > 0 && saved.idx < blocks.length ? saved.idx : 0, true, saved.t || 0));
    ui.play.onclick = toggle;
    $('.say-prev', bar).onclick = () => go(audio.currentTime > 3 ? idx : idx - 1, playing);
    $('.say-next', bar).onclick = () => go(idx + 1, playing);
    $('.say-close', bar).onclick = () => {
      audio.pause(); clearTimeout(gapTimer); setPlaying(false); save();
      opened = false; bar.hidden = true; document.body.classList.remove('say-open');
      blocks.forEach((el) => el.classList.remove('say-on'));
      saved.idx = idx; saved.t = audio.currentTime; label();
    };
    const showSpeed = () => { ui.speed.textContent = speed + '×'; };
    showSpeed();
    ui.speed.onclick = () => { speed = SPEEDS[(SPEEDS.indexOf(speed) + 1) % SPEEDS.length]; audio.playbackRate = speed; showSpeed(); ticks(); progress(); save(); };
    ui.voice.onchange = () => { const was = playing; voice = ui.voice.value; ticks(); go(idx, was); };

    // seek by clicking or dragging the bar
    const seek = (x) => {
      const r = ui.track.getBoundingClientRect();
      const t = Math.max(0, Math.min(1, (x - r.left) / r.width)) * total();
      let i = 0, acc = 0;
      while (i < clips().length - 1 && acc + clips()[i].dur < t) acc += clips()[i++].dur;
      go(i, playing, t - acc);
    };
    ui.track.addEventListener('pointerdown', (e) => { seek(e.clientX); });
    ui.track.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight') { e.preventDefault(); go(idx + 1, playing); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); go(idx - 1, playing); }
    });

    // let the reader scroll away without being pulled back right away
    ['wheel', 'touchmove'].forEach((ev) => addEventListener(ev, () => { userScrollAt = Date.now(); }, { passive: true }));
    addEventListener('keydown', (e) => { if (['PageDown', 'PageUp', 'ArrowDown', 'ArrowUp', 'Home', 'End'].includes(e.key)) userScrollAt = Date.now(); });
    addEventListener('pagehide', save);

    if ('mediaSession' in navigator) {
      navigator.mediaSession.setActionHandler('play', toggle);
      navigator.mediaSession.setActionHandler('pause', toggle);
      navigator.mediaSession.setActionHandler('previoustrack', () => go(idx - 1, true));
      navigator.mediaSession.setActionHandler('nexttrack', () => go(idx + 1, true));
    }
  }).catch(() => {});
})();

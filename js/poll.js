// Logo poll on the home page. Votes are counted by a small script on weatherpower.app.
(() => {
  const box = document.getElementById('logo-poll');
  if (!box) return;
  const LOCAL = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
  const API = LOCAL ? 'http://localhost:8766/slr-poll.php' : 'https://weatherpower.app/slr-poll.php';
  const KEY = 'slr-poll-logo';
  const msg = box.querySelector('.poll-msg');
  const btns = [...box.querySelectorAll('button[data-vote]')];
  let saved = {};
  try { saved = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) {}
  if (!saved.id) saved.id = [...crypto.getRandomValues(new Uint8Array(16))].map((b) => b.toString(16).padStart(2, '0')).join('');

  const show = (c) => {
    const total = c.new + c.old;
    btns.forEach((b) => {
      const n = c[b.dataset.vote];
      const pct = total ? Math.round(n / total * 100) : 0;
      const card = b.closest('.poll-opt');
      card.classList.toggle('mine', saved.vote === b.dataset.vote);
      card.querySelector('.poll-bar i').style.width = pct + '%';
      card.querySelector('.poll-num').textContent = pct + '% (' + n + (n === 1 ? ' vote)' : ' votes)');
      b.textContent = saved.vote === b.dataset.vote ? 'Your vote' : 'Change my vote';
      b.setAttribute('aria-pressed', String(saved.vote === b.dataset.vote));
    });
    box.classList.add('voted');
    msg.textContent = 'Thanks for voting! ' + total + (total === 1 ? ' vote' : ' votes') + ' so far.';
  };
  const call = async (opts) => {
    const r = await fetch(API, { cache: 'no-store', ...opts });
    if (!r.ok) throw r.status;
    return r.json();
  };

  btns.forEach((b) => b.addEventListener('click', async () => {
    if (saved.vote === b.dataset.vote) return;
    btns.forEach((x) => { x.disabled = true; });
    msg.textContent = 'Sending your vote...';
    try {
      const c = await call({ method: 'POST', body: new URLSearchParams({ id: saved.id, vote: b.dataset.vote }) });
      saved.vote = b.dataset.vote;
      try { localStorage.setItem(KEY, JSON.stringify(saved)); } catch (e) {}
      show(c);
    } catch (e) {
      msg.textContent = e === 429 ? 'Too many votes from this connection today. Try again tomorrow.' : 'Your vote did not go through. Try again in a minute.';
    }
    btns.forEach((x) => { x.disabled = false; });
  }));
  if (saved.vote) call().then(show).catch(() => {});
})();

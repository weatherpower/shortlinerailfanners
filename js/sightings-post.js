// Josh's posting page. Saves a sighting by committing data/sightings.json through the GitHub API.
// The GitHub token is typed in once on Josh's phone and kept only in that browser (localStorage).
(() => {
  const { $ } = RF;
  const REPO = 'weatherpower/shortlinerailfanners';
  const FILE = 'data/sightings.json';
  const TK = 'slr-gh-token';
  const api = `https://api.github.com/repos/${REPO}/contents/${FILE}`;

  const token = () => localStorage.getItem(TK) || '';
  const status = (t, bad) => { const s = $('#status'); s.textContent = t; s.className = 'status' + (bad ? ' bad' : ''); };
  const b64 = (s) => btoa(String.fromCharCode(...new TextEncoder().encode(s)));
  const unb64 = (s) => new TextDecoder().decode(Uint8Array.from(atob(s.replace(/\n/g, '')), (c) => c.charCodeAt(0)));
  const local = (d) => { const z = new Date(d.getTime() - d.getTimezoneOffset() * 60000); return z.toISOString().slice(0, 16); };

  function showSetup() {
    const has = !!token();
    $('#setup').hidden = has;
    $('#post').hidden = !has;
  }

  $('#save-token').addEventListener('click', () => {
    const t = $('#token').value.trim();
    if (!t) return;
    localStorage.setItem(TK, t);
    $('#token').value = '';
    showSetup();
  });
  $('#forget').addEventListener('click', () => { localStorage.removeItem(TK); showSetup(); });
  $('#now').addEventListener('click', () => { $('#time').value = local(new Date()); });
  $('#time').value = local(new Date());

  $('#post').addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = new FormData(e.target);
    const entry = {
      time: new Date(f.get('time')).toISOString(),
      road: f.get('road'),
      direction: f.get('direction') || '',
      place: f.get('place').trim(),
      units: f.get('units').trim(),
      notes: f.get('notes').trim(),
      video: (f.get('video').trim().match(/(?:v=|youtu\.be\/|shorts\/)([\w-]{11})/) || [])[1] || '',
    };
    const btn = $('#post button[type=submit]');
    btn.disabled = true;
    status('Posting…');
    try {
      const h = { Authorization: 'Bearer ' + token(), Accept: 'application/vnd.github+json' };
      const cur = await fetch(api, { headers: h, cache: 'no-store' });
      if (cur.status === 401) throw new Error('GitHub said the token is wrong or expired. Tap "Forget token" and set it up again.');
      if (!cur.ok) throw new Error('GitHub error ' + cur.status);
      const j = await cur.json();
      const data = JSON.parse(unb64(j.content));
      data.sightings.unshift(entry);
      const put = await fetch(api, {
        method: 'PUT', headers: h,
        body: JSON.stringify({ message: `Sighting: ${entry.road}${entry.place ? ' at ' + entry.place : ''}`, content: b64(JSON.stringify(data, null, 1) + '\n'), sha: j.sha }),
      });
      if (!put.ok) throw new Error('GitHub error ' + put.status + (put.status === 409 ? ' (try again)' : ''));
      status('Posted. It shows on the Sightings page in about a minute.');
      e.target.reset();
      $('#time').value = local(new Date());
    } catch (err) {
      status(err.message, true);
    } finally {
      btn.disabled = false;
    }
  });

  showSetup();
})();

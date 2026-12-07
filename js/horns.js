// Horn library: horn and horn-salute videos from the channel, plus picked moments in longer videos.
(() => {
  const { $, card, loadVideos } = RF;
  const HORN = /\bhorns?\b|salute|\bk5la\b|\bnathan\b|\bleslie\b/i;
  const NOT = /car beeps|trainz|run ?8/i;
  // Horn moments inside longer videos: [video id, start second, label].
  const MOMENTS = [
    ['iYZACiR2UAw', 355, 'KRR 4073 horn at the crossing'],
  ];

  loadVideos().then((videos) => {
    const byId = new Map(videos.map((v) => [v.id, v]));
    const moments = MOMENTS.filter(([id]) => byId.has(id)).map(([id, start, label]) => ({ ...byId.get(id), start, title: label + ' | ' + byId.get(id).title }));
    const horns = videos.filter((v) => HORN.test(v.title) && !NOT.test(v.title));
    const all = [...moments, ...horns];
    $('#horn-count').textContent = `${all.length} horns`;
    $('#horns').innerHTML = all.map((v) => card(v, v.start ? ` · starts at ${Math.floor(v.start / 60)}:${String(v.start % 60).padStart(2, '0')}` : '')).join('');
  });
})();

// Fetches the newest @shortlinerailfanners uploads and writes data/videos.json.
// The API key is read from WeBot's .env and never written into the site.
// Usage: node scripts/update-videos.mjs [--push]
import fs from 'fs';
import path from 'path';
import { execFileSync } from 'child_process';
import { fileURLToPath } from 'url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ENV = process.env.SLR_ENV || 'C:/Users/Josh/Documents/WeBot-Recovered/.env';
const CHANNEL = 'UCinGoLRCok0tItVSfUMdD3A';
const UPLOADS = 'UUinGoLRCok0tItVSfUMdD3A';
const MAX = 500;

const key = (fs.readFileSync(ENV, 'utf8').match(/^YOUTUBE_API_KEY=(.*)$/m) || [])[1]?.trim();
if (!key) throw new Error('YOUTUBE_API_KEY not found in ' + ENV);

const api = async (p, q) => {
  const u = new URL('https://www.googleapis.com/youtube/v3/' + p);
  for (const [k, v] of Object.entries({ ...q, key })) u.searchParams.set(k, v);
  const r = await fetch(u);
  const j = await r.json();
  if (j.error) throw new Error(p + ': ' + j.error.message);
  return j;
};

// Locomotive numbers like "KRR 4073" or "CPKC 1776" in titles, descriptions and tags.
const MARKS = 'KRR|BNSF|CPKC|KCSM|KCS|UP|DQE|TOE|CP|NS|CSX|CN|GMTX|SLWC|MRL|FURX|HLCX|CEFX|NREX|LTEX|GATX|EMDX|WAMX|PRLX|AMTK|TXR';
const UNIT = new RegExp('\\b(' + MARKS + ')\\s?#?\\s?(\\d{2,5})\\b', 'g');
const SIM = /trainz|run ?8|in loving memory/i; // sims, and the Chevy tribute (MRL4316 was his name, not a sighting)
const units = (v) => {
  if (SIM.test(v.snippet.title)) return [];
  const text = [v.snippet.title, v.snippet.description || '', ...(v.snippet.tags || [])].join('\n');
  return [...new Set([...text.matchAll(UNIT)].map((m) => m[1] + ' ' + m[2]))];
};

const secs = (iso) => {
  const m = iso?.match(/P(?:(\d+)D)?T?(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/) || [];
  return (+m[1] || 0) * 86400 + (+m[2] || 0) * 3600 + (+m[3] || 0) * 60 + (+m[4] || 0);
};

const ch = (await api('channels', { part: 'snippet,statistics', id: CHANNEL })).items[0];

const ids = [];
let page = '';
while (ids.length < MAX) {
  const j = await api('playlistItems', { part: 'contentDetails', playlistId: UPLOADS, maxResults: 50, ...(page && { pageToken: page }) });
  ids.push(...j.items.map((i) => i.contentDetails.videoId));
  if (!(page = j.nextPageToken)) break;
}

const videos = [];
for (let i = 0; i < ids.length; i += 50) {
  const j = await api('videos', { part: 'snippet,contentDetails,statistics,liveStreamingDetails', id: ids.slice(i, i + 50).join(',') });
  for (const v of j.items) {
    if (v.snippet.liveBroadcastContent === 'upcoming') continue;
    const d = secs(v.contentDetails.duration);
    videos.push({
      id: v.id,
      title: v.snippet.title,
      published: v.liveStreamingDetails?.actualStartTime || v.snippet.publishedAt,
      seconds: d,
      views: +v.statistics.viewCount || 0,
      short: d > 0 && d <= 180 && !v.liveStreamingDetails,
      live: v.snippet.liveBroadcastContent === 'live',
      stream: !!v.liveStreamingDetails,
      tags: (v.snippet.tags || []).slice(0, 12),
      description: (v.snippet.description || '').slice(0, 300),
      units: units(v),
    });
  }
}
videos.sort((a, b) => b.published.localeCompare(a.published));

const out = {
  updated: new Date().toISOString(),
  channel: {
    title: ch.snippet.title,
    handle: ch.snippet.customUrl,
    subscribers: +ch.statistics.subscriberCount,
    views: +ch.statistics.viewCount,
    videoCount: +ch.statistics.videoCount,
  },
  videos,
};

const file = path.join(ROOT, 'data', 'videos.json');
fs.mkdirSync(path.dirname(file), { recursive: true });
const before = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : null;
const strip = (o) => o && JSON.stringify({ ...o, updated: 0 });
fs.writeFileSync(file, JSON.stringify(out));
console.log(`${videos.length} videos, newest: ${videos[0]?.title}`);

if (process.argv.includes('--push')) {
  if (strip(before) === strip(out)) { console.log('no change, not pushing'); process.exit(0); }
  const git = (...a) => execFileSync('git', ['-C', ROOT, ...a], { stdio: 'inherit' });
  git('add', 'data/videos.json');
  git('commit', '-m', 'Update video list');
  git('pull', '--rebase', '--autostash'); // sightings are posted straight to GitHub from the phone
  git('push');
}

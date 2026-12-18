"""Render narration audio for the article pages.

Usage: python scripts/narrate.py krr-history dqe-history
Needs: pip install edge-tts, and ffprobe on PATH.

For each page it reads the blocks js/narrate.js reads (article h2/h3/p, then the
map heading and safety note), turns them into speakable text, and writes one mp3
per block per voice to audio/<page>/<voice>/NN.mp3 plus audio/<page>/narration.json.
Blocks whose text has not changed are not rendered again.
"""
import asyncio, hashlib, html, json, os, re, subprocess, sys
from html.parser import HTMLParser
import edge_tts

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
VOICES = {'andrew': ('en-US-AndrewNeural', 'Andrew'), 'ava': ('en-US-AvaNeural', 'Ava')}
RATE = '-4%'


class Blocks(HTMLParser):
    """Same blocks, same order as the selector in js/narrate.js."""
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.stack, self.blocks, self.cur = [], [], None

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag in ('br', 'img', 'hr', 'input', 'meta', 'link', 'source'):
            return
        parent = self.stack[-1] if self.stack else None
        in_article = any(t == 'article' for t, _ in self.stack)
        in_fig = any(t in ('figure', 'aside', 'nav') for t, _ in self.stack)
        take = False
        if self.cur is None and tag in ('h2', 'h3', 'p') and 'data-nosay' not in a:
            if in_article and not in_fig:
                take = True
            elif parent and parent[0] == 'section' and parent[1].get('id') == 'map':
                take = tag in ('h2', 'p')
        self.stack.append((tag, a))
        if take:
            self.cur = [len(self.stack), tag, a.get('class', ''), []]

    def handle_endtag(self, tag):
        if self.cur and len(self.stack) == self.cur[0] and self.stack[-1][0] == tag:
            text = re.sub(r'\s+', ' ', ''.join(self.cur[3])).strip()
            self.blocks.append({'tag': self.cur[1], 'cls': self.cur[2], 'text': text})
            self.cur = None
        while self.stack:
            t, _ = self.stack.pop()
            if t == tag:
                break

    def handle_data(self, data):
        if self.cur:
            self.cur[3].append(data)


SAY = [
    (r'\bKiamichi\b', 'Kya-meechee'),
    (r'\bTO&E\b', 'T O and E'), (r'\bDQE\b', 'D Q E'), (r'\bKRR\b', 'K R R'),
    (r'\bCPKC\b', 'C P K C'), (r'\bBNSF\b', 'B N S F'), (r'\bFRA\b', 'F R A'), (r'\bBN\b', 'B N'),
    (r'\bG&W\b', 'G and W'), (r'\bC&O\b', 'C and O'), (r'\bT&P\b', 'T and P'),
    (r'\bD-?(\d+)\b', r'D \1'), (r'\bSL1\b', 'S L 1'),
    (r'\b(GP|SD|SW)(\d+)(?:-(\d))?(s?)\b', lambda m: ' '.join(m.group(1)) + ' ' + m.group(2) + (' ' + m.group(3) if m.group(3) else '') + ('s' if m.group(4) else '')),
    (r'\bArk\.', 'Arkansas'), (r'\bOkla\.', 'Oklahoma'), (r'\bTex\.', 'Texas'),
    (r'\bSt\. Louis', 'Saint Louis'), (r'\bLn\b', 'Lane'),
    (r'(\d)\s*–\s*(\d)', r'\1 to \2'), ('–', '-'), ('&', ' and '), ('—', ', '),
    (r'\bEMD\b', 'E M D'), (r'\bGE\b', 'G E'),
    (r'\bUP\b', 'U P'), (r'\bSTB\b', 'S T B'), (r'\bFD (\d+)', r'F D \1'), (r'Sub-No\.', 'sub number'),
]


def speakable(b):
    t = b['text']
    for a, z in SAY:
        t = re.sub(a, z, t)
    t = re.sub(r'\s+', ' ', t).strip()
    if b['tag'] in ('h2', 'h3') or 'year' in b['cls']:
        t = t.rstrip('.') + '.'
    return t


async def render(text, voice, path):
    for i in range(4):
        try:
            await edge_tts.Communicate(text, voice, rate=RATE).save(path)
            return
        except Exception:
            await asyncio.sleep(3 * (i + 1))
    raise RuntimeError('tts failed: ' + path)


def duration(path):
    out = subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', path], capture_output=True, text=True).stdout
    return round(float(out.strip()), 2)


async def page(name):
    src = open(os.path.join(ROOT, name, 'index.html'), encoding='utf-8').read()
    p = Blocks(); p.feed(src)
    blocks = [b for b in p.blocks if b['text']]
    out_dir = os.path.join(ROOT, 'audio', name)
    man_path = os.path.join(out_dir, 'narration.json')
    old = json.load(open(man_path, encoding='utf-8')) if os.path.exists(man_path) else {}
    man = {'page': name, 'count': len(blocks), 'voices': {}}
    sem = asyncio.Semaphore(4)
    for key, (voice, label) in VOICES.items():
        vdir = os.path.join(out_dir, key); os.makedirs(vdir, exist_ok=True)
        prev = {c['hash']: c for c in old.get('voices', {}).get(key, {}).get('clips', [])}
        clips, jobs = [], []
        for i, b in enumerate(blocks):
            text = speakable(b)
            h = hashlib.sha1((voice + RATE + text).encode()).hexdigest()[:12]
            fn = f'{i:02d}-{h}.mp3'
            clips.append({'file': fn, 'hash': h, 'text': b['text'][:60]})
            if not os.path.exists(os.path.join(vdir, fn)):
                async def job(text=text, fn=fn):
                    async with sem:
                        await render(text, voice, os.path.join(vdir, fn))
                jobs.append(job())
        await asyncio.gather(*jobs)
        keep = {c['file'] for c in clips}
        for f in os.listdir(vdir):
            if f.endswith('.mp3') and f not in keep:
                os.remove(os.path.join(vdir, f))
        for c in clips:
            c['dur'] = prev[c['hash']]['dur'] if c['hash'] in prev and prev[c['hash']]['file'] == c['file'] else duration(os.path.join(vdir, c['file']))
        man['voices'][key] = {'label': label, 'clips': clips, 'total': round(sum(c['dur'] for c in clips), 1)}
        print(name, key, len(clips), 'clips', man['voices'][key]['total'], 's', len(jobs), 'rendered')
    json.dump(man, open(man_path, 'w', encoding='utf-8'), indent=1)


if __name__ == '__main__':
    for n in sys.argv[1:] or ['krr-history', 'dqe-history']:
        asyncio.run(page(n))

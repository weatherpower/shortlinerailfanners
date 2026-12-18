"""Builds /locomotives/ from data/locos.json and data/videos.json.
Run: python scripts/build_locos.py   (then bump nothing: pages link css/locos.css?v=VER)"""
import json, os, html, re, datetime
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
VER = '20261218e'
L = json.load(open(os.path.join(ROOT, 'data/locos.json'), encoding='utf-8'))
V = json.load(open(os.path.join(ROOT, 'data/videos.json'), encoding='utf-8'))
V = V['videos'] if isinstance(V, dict) else V
SRC = L['sources']; UNITS = {u['id']: u for u in L['units']}
e = lambda s: html.escape(str(s), quote=True)
thumb = lambda vid: f'https://i.ytimg.com/vi/{vid}/hqdefault.jpg'
def nice_date(d): dt = datetime.date.fromisoformat(d[:10]); return dt.strftime('%B ') + str(dt.day) + dt.strftime(', %Y')

def videos_for(num, extra=()):
    out = [x for x in V if x['id'] in extra]
    for x in V:
        if f'KRR {num}' in (x.get('units') or []) or re.search(r'(?<!\d)' + num + r'(?!\d)', x.get('title', '')) or ('KRR ' + num) in x.get('description', ''):
            if x not in out: out.append(x)
    return sorted(out, key=lambda x: x.get('published', ''), reverse=True)

def page(title, desc, body, image=None, path='', body_class=''):
    img = image or 'https://shortlinerailfanners.com/img/share-3392.jpg'
    return f'''<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{e(title)} | Shortline Railfanners</title>
<meta name="description" content="{e(desc)}">
<meta property="og:title" content="{e(title)}">
<meta property="og:description" content="{e(desc)}">
<meta property="og:image" content="{e(img)}">
<link rel="canonical" href="https://shortlinerailfanners.com/{path}">
<meta name="theme-color" content="#111111">
<link rel="icon" href="/favicon.ico" sizes="any">
<link rel="icon" type="image/png" sizes="32x32" href="/img/icon-32.png">
<link rel="apple-touch-icon" href="/img/icon-180.png">
<link rel="stylesheet" href="/css/site.css?v=20261218k">
<link rel="stylesheet" href="/css/locos.css?v={VER}">
</head>
<body class="{body_class}">
<header class="top">
  <div class="wrap top-in">
    <a class="brand" href="/"><img src="/img/icon-64.png" alt="" width="40" height="40">Shortline Railfanners</a>
    <nav>
      <a href="/#videos">Videos</a>
      <a href="/locomotives/">Locomotives</a>
      <a href="/roster/">Roster</a>
      <a href="/kiamichi/">Kiamichi line</a>
      <a class="yt" href="https://www.youtube.com/@shortlinerailfanners?sub_confirmation=1" target="_blank" rel="noopener">Subscribe</a>
    </nav>
  </div>
</header>
<main class="lp">
{body}
</main>
<footer class="foot">
  <div class="wrap">
    &copy; 2026 Shortline Railfanners &middot;
    <a href="/">Home</a> &middot;
    <a href="/locomotives/">Locomotives</a> &middot;
    <a href="/roster/">Roster</a> &middot;
    <a href="/krr-history/">KRR history</a> &middot;
    <a href="/kiamichi/">Kiamichi line</a> &middot;
    <a href="https://weatherpower.app" target="_blank" rel="noopener">WeatherPower</a>
  </div>
</footer>
</body>
</html>
'''

def write(rel, text):
    p = os.path.join(ROOT, rel); os.makedirs(os.path.dirname(p), exist_ok=True)
    open(p, 'w', encoding='utf-8', newline='\n').write(text)

def sources_html(keys):
    return '<div class="srcs">Sources: ' + ' &middot; '.join(f'<a href="{e(SRC[k]["url"])}" target="_blank" rel="noopener">{e(SRC[k]["name"])}</a>' for k in keys) + '</div>'

def vid_grid(vs):
    return '<div class="vids">' + ''.join(
        f'<a href="https://www.youtube.com/watch?v={e(x["id"])}" target="_blank" rel="noopener"><img loading="lazy" src="{thumb(x["id"])}" alt="">{e(x["title"])}<br><small style="color:#888">{nice_date(x["published"])}</small></a>'
        for x in vs) + '</div>'



PAINT = {'gw': 'Genesee & Wyoming orange, black and yellow', 'red': 'red and gray', 'helm': 'Helm blue, from its HLCX lease days'}
def render_block(b):
    k = b[0]
    if k == 'p': return f'<p>{e(b[1])}</p>'
    if k == 'h': return f'<h2>{e(b[1])}</h2>'
    if k == 'video': return f'<figure class="vid"><div class="player"><iframe loading="lazy" src="https://www.youtube-nocookie.com/embed/{e(b[1])}?rel=0" title="{e(b[2])}" allow="encrypted-media; picture-in-picture" allowfullscreen></iframe></div><figcaption class="cap">{e(b[2])}</figcaption></figure>'
    return ''

cards = []
lease_cards = []
units = L['units']
for i, u in enumerate(units):
    vs = videos_for(u['num'], u.get('videos', ()))
    hero = None
    for pv in vs:
        if not pv.get('short'): hero = pv['id']; break
    hero = u.get('hero') or hero or (vs[0]['id'] if vs else None)
    facts = f"""<aside class="facts"><h2>The facts</h2><dl>
<dt>Model</dt><dd>{e(u["model"])}</dd><dt>Builder</dt><dd>{e(u["builder"])}</dd><dt>Built</dt><dd>{e(u["built"])}</dd>
<dt>Serial</dt><dd>{e(u["serial"])}</dd><dt>Power</dt><dd>{e(u["hp"])}</dd><dt>First number</dt><dd>{e(u["first"])}</dd><dt>Paint today</dt><dd>{e(PAINT[u["paint"]])}</dd></dl>
<h2 style="margin-top:18px">Every number it has carried</h2><ol class="chain">{''.join(f"<li>{e(c)}</li>" for c in u["chain"])}</ol></aside>"""
    note = f'<p class="notebox">{e(u["note"])}</p>' if u.get('note') else ''
    story = ''.join(render_block(b) for b in u.get('story') or [['p', t] for t in u['history']])
    prev, nxt = units[i-1], units[(i+1) % len(units)]
    body = f"""<div class="livery"><div class="wrap">
<div class="crumbs"><a href="/locomotives/">Locomotives</a> / {e(u["mark"])} {e(u["num"])}</div>
<div class="cabnum">{e(u["num"])}</div>
<h1>{e(u["mark"])} {e(u["num"])} <span>{e(u["model"])}</span></h1>
<p class="sub">{e(u["blurb"])}</p></div></div><div class="frame"></div><div class="trim"></div>
<div class="wrap">
{f'<div class="hero tall"><img src="{u["photo"]}" alt="{e(u["mark"])} {e(u["num"])}"></div><p class="cap">My photo.</p>' if u.get('photo') else (f'<div class="hero"><img src="{thumb(hero)}" alt="{e(u["mark"])} {e(u["num"])}"></div><p class="cap">From my video.</p>' if hero else '')}
<div class="cols"><article class="prose"><h2 class="first">History</h2>{note}{story}
{sources_html(u["sources"])}</article>{facts}</div>
{(f'<section><div class="head"><h2>My videos of {e(u["mark"])} {e(u["num"])}</h2><span class="note">{len(vs)} video' + ('s' if len(vs)!=1 else '') + f'</span></div>{vid_grid(vs)}</section>') if vs else ''}
<nav class="pn"><a href="/locomotives/{prev["id"]}/">&larr; {e(prev["mark"])} {e(prev["num"])}</a><a href="/locomotives/">All locomotives</a><a href="/locomotives/{nxt["id"]}/">{e(nxt["mark"])} {e(nxt["num"])} &rarr;</a></nav>
</div>"""
    write(f'locomotives/{u["id"]}/index.html', page(f'{u["mark"]} {u["num"]} {u["model"]}', u['blurb'], body,
          thumb(hero) if hero else None, f'locomotives/{u["id"]}/', 'loco paint-' + u['paint']))
    img = u.get('photo') or thumb(hero)
    (lease_cards if u.get('lease') else cards).append(f'<a class="paint-{u["paint"]}" href="/locomotives/{u["id"]}/"><img loading="lazy" src="{img}" alt=""><i class="band"></i><div class="t"><b>{e(u["mark"])} {e(u["num"])}</b><span>{e(u["model"])} &middot; built {e(u["built"])} as {e(u["first"])}</span><p>{e(u["blurb"])}</p></div></a>')

write('locomotives/index.html', page('Kiamichi locomotives', 'The real history of every Kiamichi Railroad engine I have filmed, from its first railroad to today.',
  '<div class="page-head"><div class="wrap"><p class="kicker">Locomotives</p><h1>Kiamichi locomotives</h1><p class="lead">The engines I film on the Kiamichi Railroad, and where each one really came from. Every unit started on a different railroad, some more than 50 years ago.</p></div></div><div class="wrap">'
  f'<div class="locos">{"".join(cards)}</div><h2 id="leased" style="margin-top:36px">Leased units</h2><p class="sub" style="font-size:16px">Engines from other railroads working on the Kiamichi.</p><div class="locos">{"".join(lease_cards)}</div><p class="note small" style="margin-top:24px">Histories come from published locomotive rosters, which are linked on each page. Where they disagree, the page says so. Looking for every unit I have caught? See the <a href="/roster/">roster</a>.</p></div>',
  path='locomotives/'))
print('built', len(units), 'unit pages')

import sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import nav; nav.apply_all()

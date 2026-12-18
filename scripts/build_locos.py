"""Builds /locomotives/ and /blog/ from data/locos.json, data/blog.json and data/videos.json.
Run: python scripts/build_locos.py   (then bump nothing: pages link css/locos.css?v=VER)"""
import json, os, html, re, datetime
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
VER = '20261217a'
L = json.load(open(os.path.join(ROOT, 'data/locos.json'), encoding='utf-8'))
B = json.load(open(os.path.join(ROOT, 'data/blog.json'), encoding='utf-8'))
V = json.load(open(os.path.join(ROOT, 'data/videos.json'), encoding='utf-8'))
V = V['videos'] if isinstance(V, dict) else V
SRC = L['sources']; UNITS = {u['id']: u for u in L['units']}
e = lambda s: html.escape(str(s), quote=True)
thumb = lambda vid: f'https://i.ytimg.com/vi/{vid}/hqdefault.jpg'
def nice_date(d): dt = datetime.date.fromisoformat(d[:10]); return dt.strftime('%B ') + str(dt.day) + dt.strftime(', %Y')

def videos_for(num):
    out = []
    for x in V:
        if f'KRR {num}' in (x.get('units') or []) or re.search(r'(?<!\d)' + num + r'(?!\d)', x.get('title', '')) or ('KRR ' + num) in x.get('description', ''):
            out.append(x)
    return sorted(out, key=lambda x: x.get('published', ''), reverse=True)

def page(title, desc, body, image=None, path=''):
    img = image or 'https://shortlinerailfanners.com/img/banner.jpg'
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
<link rel="stylesheet" href="/css/site.css?v=20261207d">
<link rel="stylesheet" href="/css/locos.css?v={VER}">
</head>
<body>
<header class="top">
  <div class="wrap top-in">
    <a class="brand" href="/"><img src="/img/icon-64.png" alt="" width="40" height="40">Shortline Railfanners</a>
    <nav>
      <a href="/#videos">Videos</a>
      <a href="/locomotives/">Locomotives</a>
      <a href="/blog/">Blog</a>
      <a href="/roster/">Roster</a>
      <a href="/kiamichi/">Kiamichi line</a>
      <a class="yt" href="https://www.youtube.com/@shortlinerailfanners?sub_confirmation=1" target="_blank" rel="noopener">Subscribe</a>
    </nav>
  </div>
</header>
<main class="wrap lp">
{body}
</main>
<footer class="foot">
  <div class="wrap">
    &copy; 2026 Shortline Railfanners &middot;
    <a href="/">Home</a> &middot;
    <a href="/locomotives/">Locomotives</a> &middot;
    <a href="/blog/">Blog</a> &middot;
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

post_by_slug = {p['slug']: p for p in B['posts']}

# ---- unit pages ----
cards = []
for u in L['units']:
    vs = videos_for(u['num'])
    hero = vs[0]['id'] if vs else None
    for pv in vs:
        if not pv.get('short'): hero = pv['id']; break
    hero = u.get('hero') or hero
    u['_hero'] = hero
    facts = f'''<aside class="facts"><h2>The facts</h2><dl>
<dt>Model</dt><dd>{e(u["model"])}</dd><dt>Builder</dt><dd>{e(u["builder"])}</dd><dt>Built</dt><dd>{e(u["built"])}</dd>
<dt>Serial</dt><dd>{e(u["serial"])}</dd><dt>Power</dt><dd>{e(u["hp"])}</dd><dt>First number</dt><dd>{e(u["first"])}</dd></dl>
<h2 style="margin-top:18px">Every number it has carried</h2><ol class="chain">{''.join(f"<li>{e(c)}</li>" for c in u["chain"])}</ol></aside>'''
    post = post_by_slug.get(u.get('blog'))
    read = f'<p><a href="/blog/{post["slug"]}/">Read the full story: {e(post["title"])} &rarr;</a></p>' if post else ''
    note = f'<p class="notebox">{e(u["note"])}</p>' if u.get('note') else ''
    body = f'''<div class="crumbs"><a href="/locomotives/">Locomotives</a> / KRR {e(u["num"])}</div>
<h1>KRR {e(u["num"])} <span style="color:#f0884a;font-weight:400">{e(u["model"])}</span></h1>
<p class="sub">{e(u["blurb"])}</p>
{f'<div class="hero"><img src="https://i.ytimg.com/vi/{hero}/hqdefault.jpg" alt="KRR {e(u["num"])}"></div><p class="cap">From my video.</p>' if hero else ''}
<div class="cols"><div class="prose"><h2>History</h2>{note}{''.join(f"<p>{e(p)}</p>" for p in u["history"])}{read}
{sources_html(u["sources"])}</div>{facts}</div>
<section><div class="head"><h2>My videos of KRR {e(u["num"])}</h2><span class="note">{len(vs)} video{'s' if len(vs)!=1 else ''}</span></div>{vid_grid(vs)}</section>'''
    write(f'locomotives/{u["id"]}/index.html', page(f'KRR {u["num"]} {u["model"]}', u['blurb'], body,
          f'https://i.ytimg.com/vi/{hero}/hqdefault.jpg' if hero else None, f'locomotives/{u["id"]}/'))
    cards.append(f'<a href="/locomotives/{u["id"]}/"><img loading="lazy" src="{thumb(hero)}" alt=""><div class="t"><b>KRR {e(u["num"])}</b><span>{e(u["model"])} &middot; built {e(u["built"])} as {e(u["first"])}</span><p>{e(u["blurb"])}</p></div></a>')

write('locomotives/index.html', page('Kiamichi locomotives', 'The real history of every Kiamichi Railroad engine I have filmed, from its first railroad to today.',
  '<h1 style="margin-top:28px">Kiamichi locomotives</h1><p class="sub">The engines I film on the Kiamichi Railroad, and where each one really came from. Every unit started on a different railroad, some more than 50 years ago.</p>'
  f'<div class="locos">{"".join(cards)}</div><p class="note small" style="margin-top:24px">Histories come from published locomotive rosters, which are linked on each page. Where they disagree, the page says so. Looking for every unit I have caught? See the <a href="/roster/">roster</a>.</p>',
  path='locomotives/'))

# ---- blog ----
def render_block(b):
    k = b[0]
    if k == 'p': return f'<p>{e(b[1])}</p>'
    if k == 'h': return f'<h2>{e(b[1])}</h2>'
    if k == 'video': return f'<figure class="vid"><div class="player"><iframe loading="lazy" src="https://www.youtube-nocookie.com/embed/{e(b[1])}?rel=0" title="{e(b[2])}" allow="encrypted-media; picture-in-picture" allowfullscreen></iframe></div><figcaption class="cap">{e(b[2])}</figcaption></figure>'
    if k == 'sources': return sources_html(b[1])
    return ''
items = []
for p in B['posts']:
    u = UNITS.get(p['unit'])
    others = [q for q in B['posts'] if q is not p][:3]
    more = '<div class="more-posts"><h2>More from the blog</h2><ul>' + ''.join(f'<li><a href="/blog/{q["slug"]}/">{e(q["title"])}</a></li>' for q in others) + '</ul></div>'
    unit_link = f'<p><a href="/locomotives/{u["id"]}/">KRR {e(u["num"])}: facts, every number it carried, and all my videos &rarr;</a></p>' if u else ''
    body = f'''<div class="crumbs"><a href="/blog/">Blog</a> / {nice_date(p["date"])}</div>
<h1>{e(p["title"])}</h1><p class="sub">{e(p["dek"])}</p>
<div class="hero"><img src="https://i.ytimg.com/vi/{e(p["hero"])}/hqdefault.jpg" alt=""></div><p class="cap">From my video.</p>
<article class="prose" style="margin-top:22px">{"".join(render_block(b) for b in p["body"])}{unit_link}</article>{more}'''
    write(f'blog/{p["slug"]}/index.html', page(p['title'], p['dek'], body, thumb(p['hero']), f'blog/{p["slug"]}/'))
    items.append(f'<a href="/blog/{p["slug"]}/"><img loading="lazy" src="{thumb(p["hero"])}" alt=""><div><b>{e(p["title"])}</b><small>{nice_date(p["date"])}</small><p>{e(p["dek"])}</p></div></a>')
write('blog/index.html', page('Blog', 'Stories from the Kiamichi Railroad and the engines that run on it.',
  '<h1 style="margin-top:28px">Blog</h1><p class="sub">Stories behind the engines I film, checked against real locomotive rosters.</p>' + f'<div class="posts">{"".join(items)}</div>', path='blog/'))
print('built', len(L['units']), 'unit pages,', len(B['posts']), 'posts')

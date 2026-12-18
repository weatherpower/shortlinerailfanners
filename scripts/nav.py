"""One header for every page. Run: python scripts/nav.py
Replaces <header class="top">...</header> in every index.html and adds js/nav.js."""
import os, re
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
JSV = '20261218c'
MENU = [
  ('videos', 'Videos', [
    ('/#videos', 'All videos', 'Search every video, filter by railroad'),
    ('/#shorts', 'Shorts', 'Quick clips'),
    ('/sightings/', 'Sightings', "What's been moving lately"),
  ]),
  ('locomotives', 'Locomotives', [
    ('/locomotives/', 'Kiamichi locomotives', 'Where each engine came from'),
    ('/locomotives/#leased', 'Leased units', 'Engines on loan from other railroads'),
    ('/roster/', 'Roster and checklist', "Every unit I've caught"),
    ('/horns/', 'Horn library', 'Horn salutes and horn shows'),
  ]),
  ('history', 'History', [
    ('/krr-history/', 'Kiamichi Railroad history', '1901 to today, with read-aloud'),
    ('/dqe-history/', 'DQE and TO&amp;E history', 'The Dierks lumber railroads'),
    ('/trackage-rights/', 'Trackage rights, 2027', 'Proposed KRR rights on UP, Durant to Denison'),
  ]),
  ('railfanning', 'Railfanning', [
    ('/kiamichi/', 'Kiamichi line guide', 'The KRR on the map, town by town'),
    ('/#map', 'Railfan map', 'Spots and crossings'),
    ('/#forecast', 'Railfan forecast', 'Golden-hour light, from WeatherPower'),
    ('/scanner/', 'Scanner frequencies', 'KRR, CPKC, BNSF, UP and DQE'),
    ('/guide/', 'New railfan guide', 'Safety and the words you will hear'),
  ]),
  ('about', 'About', [
    ('/#about', 'About the channel', ''),
    ('/chevy/', "Chevy's tribute", 'Sooner State Railfan, 2010 to 2026'),
    ('/wrapped/', '2026 Wrapped', 'My year in railfanning'),
    ('https://weatherpower.app', 'WeatherPower', 'Weather by the same guy'),
  ]),
]
# Notifications under the bell. Newest first. Change the id to show it as new again.
NOTES = [
  ('logo-poll-2026', '/#logo-poll', 'Vote', 'Which logo do you like?', 'I might switch to a new one with KRR 3377. Pick your favorite.'),
  ('trackage-2027', '/trackage-rights/', 'Proposed for 2027', 'KRR trackage rights on Union Pacific, Durant to Denison', 'Comments are due February 16, 2027. Read more and listen.'),
  ('chevy-2026', '/chevy/', 'In loving memory', 'Chevy Wyatt, Sooner State Railfan, 2010 to 2026', 'His tribute, and how to help his family.'),
]

SECTION = {'locomotives': 'locomotives', 'roster': 'locomotives', 'horns': 'locomotives',
           'krr-history': 'history', 'dqe-history': 'history', 'trackage-rights': 'history',
           'kiamichi': 'railfanning', 'scanner': 'railfanning', 'guide': 'railfanning',
           'sightings': 'videos', 'chevy': 'about', 'wrapped': 'about'}

def header(section=''):
    groups = []
    for key, label, items in MENU:
        links = ''.join(
            f'<a href="{h}"{" target=\"_blank\" rel=\"noopener\"" if h.startswith("http") else ""}><b>{t}</b>{f"<span>{d}</span>" if d else ""}</a>'
            for h, t, d in items)
        cur = ' class="dd cur"' if key == section else ' class="dd"'
        groups.append(f'<div{cur}><button type="button" aria-expanded="false">{label}<i aria-hidden="true"></i></button><div class="menu">{links}</div></div>')
    return ('<header class="top">\n  <div class="wrap top-in">\n'
            '    <a class="brand" href="/"><img src="/img/icon-64.png" alt="" width="40" height="40">Shortline Railfanners</a>\n'
            '    <button class="theme-btn" type="button" aria-label="Switch between dark and light mode" title="Dark or light mode">'
            '<svg class="i-sun" viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><circle cx="12" cy="12" r="4.5" fill="currentColor"/><g stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8"/></g></svg>'
            '<svg class="i-moon" viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path fill="currentColor" d="M20.5 14.6A8.5 8.5 0 0 1 9.4 3.5a8.5 8.5 0 1 0 11.1 11.1Z"/></svg></button>\n'
            '    <div class="bell"><button class="bell-btn" type="button" aria-expanded="false" aria-label="Notifications" data-ids="' + ' '.join(n[0] for n in NOTES) + '">'
            '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path fill="currentColor" d="M12 22a2.5 2.5 0 0 0 2.45-2h-4.9A2.5 2.5 0 0 0 12 22Zm7-6V11a7 7 0 0 0-5.5-6.84V3.5a1.5 1.5 0 0 0-3 0v.66A7 7 0 0 0 5 11v5l-2 2v1h18v-1l-2-2Z"/></svg>'
            '<b class="bell-dot" hidden></b></button>'
            '<div class="bell-panel" hidden><p class="bell-title">Notifications</p>' +
            ''.join(f'<a href="{h}" data-id="{i}"><span class="k">{k}</span><b>{t}</b><span>{d}</span></a>' for i, h, k, t, d in NOTES) +
            '</div></div>\n'
            '    <button class="menu-btn" type="button" aria-expanded="false" aria-controls="mainnav">Menu</button>\n'
            '    <nav id="mainnav" class="mainnav" aria-label="Main">\n      ' + '\n      '.join(groups) + '\n'
            '      <a class="yt" href="https://www.youtube.com/@shortlinerailfanners?sub_confirmation=1" target="_blank" rel="noopener">Subscribe</a>\n'
            '    </nav>\n  </div>\n</header>')

FONTS = ('<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>'
         '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@500;600;700&display=swap">')
LABEL = {k: l for k, l, _ in MENU}
KEEP_FOOT = ('chevy',)  # pages with their own footer
FIXED_THEME = ('krr-history', 'dqe-history', 'trackage-rights', 'chevy', 'wrapped')  # own look, no light mode
THEME_JS = ('<script>try{if(!document.documentElement.hasAttribute("data-fixed")&&localStorage.getItem("slr-theme")==="light")'
            'document.documentElement.classList.add("lt")}catch(e){}</script>')

def footer():
    cols = ''.join(f'<div><h4>{label}</h4>' + ''.join(
        f'<a href="{h}"{" target=\"_blank\" rel=\"noopener\"" if h.startswith("http") else ""}>{t}</a>' for h, t, _ in items) + '</div>'
        for key, label, items in MENU)
    return ('<footer class="foot">\n  <div class="wrap foot-grid">\n'
            '    <div class="foot-brand"><a class="brand" href="/"><img src="/img/icon-64.png" alt="" width="36" height="36">Shortline Railfanners</a>'
            '<p>Railfanning the Kiamichi Railroad and the shortlines and mainlines around southeast Oklahoma, northeast Texas and southwest Arkansas.</p>'
            '<p class="foot-wp">Weather for every chase from <a href="https://weatherpower.app" target="_blank" rel="noopener">WeatherPower</a>.</p></div>\n'
            f'    {cols}\n  </div>\n  <div class="wrap foot-base"><span>&copy; 2026 Shortline Railfanners &middot; Always watch trains from public property.</span></div>\n</footer>')

def page_head(s, section):
    """Move a plain page title + intro into a header band under the menu."""
    if '<div class="page-head">' in s: return s
    kicker = LABEL.get(section, '')
    m = re.search(r'<div class="head">\s*<div>\s*<h1>(.*?)</h1>\s*<p class="note">(.*?)</p>\s*</div>', s, re.S)
    if m:
        s = s[:m.start()] + '<div class="head">' + s[m.end():]
    else:
        m = re.search(r'<section class="prose">\s*<h1>(.*?)</h1>\s*<p>(.*?)</p>', s, re.S)
        if not m: return s
        s = s[:m.start()] + '<section class="prose">' + s[m.end():]
    band = (f'<div class="page-head"><div class="wrap">' + (f'<p class="kicker">{kicker}</p>' if kicker else '') +
            f'<h1>{m.group(1)}</h1><p class="lead">{m.group(2)}</p></div></div>\n')
    return s.replace('</header>\n', '</header>\n' + band, 1)

def apply(path):
    rel = os.path.relpath(path, ROOT).replace('\\', '/')
    top = rel.split('/')[0] if '/' in rel else ''
    s = open(path, encoding='utf-8').read()
    if '<header class="top">' not in s: return False
    s = re.sub(r'<header class="top">.*?</header>', lambda m: header(SECTION.get(top, '')), s, count=1, flags=re.S)
    if 'slr-theme' not in s:
        s = s.replace('<meta charset="utf-8">', '<meta charset="utf-8">\n' + THEME_JS, 1)
    if top in FIXED_THEME and '<html lang="en" data-fixed>' not in s:
        s = s.replace('<html lang="en">', '<html lang="en" data-fixed>', 1)
    if 'fonts.googleapis.com/css2?family=Barlow+Condensed' not in s:
        s = re.sub(r'(<link rel="stylesheet" href="/?css/site\.css)', FONTS + '\n' + r'\1', s, count=1)
    if top not in KEEP_FOOT:
        s = re.sub(r'<footer class="foot">.*?</footer>', lambda m: footer(), s, count=1, flags=re.S)
    if top in ('roster', 'horns', 'kiamichi', 'scanner', 'guide', 'sightings'):
        s = page_head(s, SECTION.get(top, ''))
    s = re.sub(r'<script src="/js/nav\.js\?v=[^"]*"></script>\n?', '', s)
    s = re.sub(r'<script src="/js/updated\.js\?v=[^"]*"></script>\n?', '', s)
    s = s.replace('</body>', '<script src="/js/updated.js?v=20261218b"></script>\n</body>', 1)
    s = s.replace('</body>', f'<script src="/js/nav.js?v={JSV}"></script>\n</body>', 1)
    open(path, 'w', encoding='utf-8', newline='\n').write(s)
    return True

def apply_all():
    n = 0
    for d, _, files in os.walk(ROOT):
        if any(x in d for x in ('.git', '_test', 'node_modules')): continue
        for f in files:
            if f in ('index.html', '404.html') and apply(os.path.join(d, f)): n += 1
    print('header on', n, 'pages')

if __name__ == '__main__':
    apply_all()

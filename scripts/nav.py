"""One header for every page. Run: python scripts/nav.py
Replaces <header class="top">...</header> in every index.html and adds js/nav.js."""
import os, re
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
JSV = '20261218a'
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
            '    <button class="menu-btn" type="button" aria-expanded="false" aria-controls="mainnav">Menu</button>\n'
            '    <nav id="mainnav" class="mainnav" aria-label="Main">\n      ' + '\n      '.join(groups) + '\n'
            '      <a class="yt" href="https://www.youtube.com/@shortlinerailfanners?sub_confirmation=1" target="_blank" rel="noopener">Subscribe</a>\n'
            '    </nav>\n  </div>\n</header>')

def apply(path):
    rel = os.path.relpath(path, ROOT).replace('\\', '/')
    top = rel.split('/')[0] if '/' in rel else ''
    s = open(path, encoding='utf-8').read()
    if '<header class="top">' not in s: return False
    s = re.sub(r'<header class="top">.*?</header>', lambda m: header(SECTION.get(top, '')), s, count=1, flags=re.S)
    s = re.sub(r'<script src="/js/nav\.js\?v=[^"]*"></script>\n?', '', s)
    s = s.replace('</body>', f'<script src="/js/nav.js?v={JSV}"></script>\n</body>', 1)
    open(path, 'w', encoding='utf-8', newline='\n').write(s)
    return True

def apply_all():
    n = 0
    for d, _, files in os.walk(ROOT):
        if any(x in d for x in ('.git', '_test', 'node_modules')): continue
        for f in files:
            if f == 'index.html' and apply(os.path.join(d, f)): n += 1
    print('header on', n, 'pages')

if __name__ == '__main__':
    apply_all()

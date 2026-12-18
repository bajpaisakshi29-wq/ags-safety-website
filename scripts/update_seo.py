"""Rebuild content and sitemap without a package-manager dependency."""
import json
import re
import runpy
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
runpy.run_path(str(ROOT/'scripts/build_exports.py'), run_name='__main__')
runpy.run_path(str(ROOT/'scripts/build_product_pages.py'), run_name='__main__')
gtm = re.search(r'<script>\(function\(w,d,s,l,i\).*?</script>', (ROOT/'oem-footwear/index.html').read_text(), re.S).group()
for p in ROOT.rglob('index.html'):
    s = p.read_text()
    if '/products/' in str(p) and 'GTM-NVL8Z5LT' not in s:
        s = s.replace('</head>',gtm+'</head>')
    p.write_text(s.replace('forms.js?v=3','forms.js?v=4'))
urls = []
for p in ROOT.rglob('index.html'):
    rel = p.parent.relative_to(ROOT).as_posix()
    urls.append('https://www.sicura.in/' + ('' if rel=='.' else rel+'/'))
(ROOT/'sitemap.xml').write_text('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+''.join('  <url><loc>'+u+'</loc></url>\n' for u in sorted(urls))+'</urlset>\n')
print(len(urls), 'sitemap URLs')

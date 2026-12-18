"""Validate exported URLs, links, forms, metadata and reciprocal language variants."""
import json
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlsplit, unquote
import xml.etree.ElementTree as ET

ROOT=Path(__file__).resolve().parents[1]
class Page(HTMLParser):
    def __init__(self, text):
        super().__init__(); self.tags=[];self.schemas=[];self.schema=False;self.buffer='';self.feed(text)
    def handle_starttag(self,tag,attrs):
        a=dict(attrs);self.tags.append((tag,a))
        if tag=='script' and a.get('type')=='application/ld+json':self.schema=True;self.buffer=''
    def handle_data(self,data):
        if self.schema:self.buffer+=data
    def handle_endtag(self,tag):
        if tag=='script' and self.schema:self.schemas.append(json.loads(self.buffer));self.schema=False

pages={}
for p in ROOT.rglob('index.html'):
    url='/'+p.parent.relative_to(ROOT).as_posix().strip('.')+'/'
    url=url.replace('//','/')
    pages[url]=Page(p.read_text())
errors=[]
for url,page in pages.items():
    canonical=[a['href'] for t,a in page.tags if t=='link' and a.get('rel')=='canonical']
    if canonical!=['https://www.sicura.in'+url]:errors.append((url,'canonical',canonical))
    if sum(t=='h1' for t,a in page.tags)!=1:errors.append((url,'h1 count'))
    for tag,a in page.tags:
        if tag=='link' and a.get('hreflang'):
            target=urlsplit(a['href']).path
            if target not in pages:errors.append((url,'language target',target))
            elif not any(t=='link' and v.get('hreflang') and v.get('href')=='https://www.sicura.in'+url for t,v in pages[target].tags):errors.append((url,'nonreciprocal',target))
        if tag in ['a','img','script','link']:
            val=a.get('href') if tag in ['a','link'] else a.get('src')
            if not val or urlsplit(val).scheme or val.startswith('//'):continue
            path=unquote(urlsplit(val).path)
            if not path:continue
            target=ROOT/path.lstrip('/') if path.startswith('/') else ROOT/url.lstrip('/')/path
            if not target.exists():errors.append((url,'missing link',val))
    if any(t=='form' and a.get('id')=='exportForm' for t,a in page.tags):
        assert any(t=='script' and a.get('src')=='/assets/forms.js?v=4' for t,a in page.tags)
        for field in ['company','contact','email','country','message']:
            assert any(t in ['input','textarea'] and a.get('name')==field and 'required' in a for t,a in page.tags)
sitemap={urlsplit(e.text).path for e in ET.parse(ROOT/'sitemap.xml').iter('{http://www.sitemaps.org/schemas/sitemap/0.9}loc')}
assert sitemap==set(pages),(sitemap-set(pages),set(pages)-sitemap)
assert not errors,json.dumps(errors,indent=2)
print(f'PASS: {len(pages)} pages, canonical URLs, reciprocal language links, JSON-LD, local assets, required form fields and sitemap coverage.')

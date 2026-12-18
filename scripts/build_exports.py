"""Build crawlable export pages; edit export_content.json to update translations."""
import html
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
CONTENT = json.loads((ROOT / 'scripts/export_content.json').read_text())
BASE = 'https://www.sicura.in'
KEY = re.search(r'name="access_key" value="([^"]+)"', (ROOT / 'index.html').read_text()).group(1)
TOPICS = list(CONTENT['en']['topics'])
IMAGES = {'oem-footwear':'assets/products/boot-black-orange.jpg', 'private-label-safety-footwear':'assets/products/chelsea-black.jpg', 'leather-shoe-uppers':'assets/video/posters/floor-stitch-closeup.jpg', 'military-tactical-boots':'assets/products/boot-tactical-hex.jpg', None:'assets/about-factory.jpg'}
E = html.escape

def path(locale, topic=None):
    d = CONTENT[locale]
    parts = [d['prefix'], topic or d['hub']]
    return '/' + '/'.join(p for p in parts if p) + '/'

def write(locale, topic=None):
    d = CONTENT[locale]
    title, intro = (d['topics'][topic][:2] if topic else (d['title'], d['intro']))
    url = path(locale, topic)
    language_links = ''.join(f'<a href="{path(k, topic)}" lang="{k}" hreflang="{k}"'+(' aria-current="page"' if k==locale else '')+f'>{E(v["label"])}</a>' for k,v in CONTENT.items())
    alternates = ''.join(f'<link rel="alternate" hreflang="{k}" href="{BASE}{path(k, topic)}">' for k in CONTENT)
    alternates += f'<link rel="alternate" hreflang="x-default" href="{BASE}{path("en", topic)}">'
    cards = ''.join(f'<a class="export-card" href="{path(locale,t)}"><span>0{i+1}</span><h3>{E(d["topics"][t][0])}</h3><p>{E(d["topics"][t][1])}</p><b aria-hidden="true">↗</b></a>' for i,t in enumerate(TOPICS) if t!=topic)
    process = ''.join(f'<article><span>0{i+1}</span><h3>{E(a)}</h3><p>{E(b)}</p></article>' for i,(a,b) in enumerate(d['steps']))
    paragraphs = ''.join(f'<p>{E(p)}</p>' for p in d['topics'][topic][2:]) if topic else ''
    paragraphs = f'<section class="export-copy"><h2>{E(title)}</h2>{paragraphs}</section>' if topic else ''
    fields = ''
    names = ['company','contact','email','phone','country','purchase_type','quantity','message','reference_url']
    types = ['text','text','email','tel','text','select','number','textarea','url']
    for i,(name,typ,label) in enumerate(zip(names,types,d['labels'])):
        required = ' required' if i in [0,1,2,4,5,7] else ''
        if typ=='select':
            inp = '<select id="export-purpose" name="purchase_type" required>' + ''.join(f'<option value="{v}">{E(s)}</option>' for v,s in zip(['','distribution','private-label','company-use','uppers'],d['purposes'])) + '</select>'
            ident = 'export-purpose'
        elif typ=='textarea':
            ident = 'export-message'
            inp = f'<textarea id="{ident}" name="message" rows="5" maxlength="5000" required></textarea>'
        else:
            ident = 'export-'+name
            attrs = ' min="1" step="1"' if typ=='number' else ' maxlength="250"'
            auto = {'company':'organization','contact':'name','email':'email','phone':'tel','country':'country-name'}.get(name)
            if auto: attrs += f' autocomplete="{auto}"'
            inp = f'<input id="{ident}" type="{typ}" name="{name}"{attrs}{required}>'
        fields += f'<div class="export-field'+(' full' if typ=='textarea' else '')+f'"><label for="{ident}">{E(label)}</label>{inp}</div>'
    faq = ''.join(f'<details><summary>{E(a)}</summary><p>{E(b)}</p></details>' for a,b in d['faqs'])
    graph = {'@context':'https://schema.org','@graph':[
        {'@type':'WebPage','@id':BASE+url+'#page','url':BASE+url,'name':title,'description':intro,'inLanguage':locale,'isPartOf':{'@id':BASE+'/#website'},'about':{'@id':BASE+'/#org'}},
        {'@type':'BreadcrumbList','itemListElement':[{'@type':'ListItem','position':1,'name':'SICURA','item':BASE+'/'},{'@type':'ListItem','position':2,'name':d['home'],'item':BASE+path(locale)}]+([{'@type':'ListItem','position':3,'name':title,'item':BASE+url}] if topic else [])}
    ]}
    image = '/'+IMAGES[topic]
    image_alt = {'en':'AGS Safety footwear manufacturing in Kanpur, India','es':'Fabricación de calzado AGS Safety en Kanpur, India','pt-pt':'Fabrico de calçado AGS Safety em Kanpur, Índia','pt-br':'Fabricação de calçados AGS Safety em Kanpur, Índia'}[locale]
    page = f'''<!doctype html>
<html lang="{locale}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>{E(title)} | AGS Safety India</title><meta name="description" content="{E(intro,quote=True)}">
<link rel="canonical" href="{BASE}{url}">{alternates}
<meta property="og:type" content="website"><meta property="og:title" content="{E(title,quote=True)} | AGS Safety"><meta property="og:description" content="{E(intro,quote=True)}"><meta property="og:url" content="{BASE}{url}"><meta property="og:image" content="{BASE}{image}"><meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/favicon-32.png"><link rel="stylesheet" href="/assets/export.css?v=1">
<script type="application/ld+json">{json.dumps(graph,ensure_ascii=False)}</script>
<script>(function(w,d,s,l,i){{w[l]=w[l]||[];w[l].push({{'gtm.start':new Date().getTime(),event:'gtm.js'}});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);}})(window,document,'script','dataLayer','GTM-NVL8Z5LT');</script>
<script src="/assets/forms.js?v=4" defer></script><script src="/assets/export-tracking.js?v=1" defer></script>
</head><body>
<header><div class="export-wrap"><a class="export-brand" href="/">SICURA<span>by AGS Safety</span></a><a href="{path(locale)}">{E(d['nav'])}</a><a class="small-cta" href="#enquiry">{E(d['quote'])} ↗</a></div><nav class="export-languages" aria-label="Language">{language_links}</nav></header>
<main><section class="export-hero export-wrap"><div><p class="eyebrow">{E(d['eyebrow'])}</p><h1>{E(title)}</h1><p class="lede">{E(intro)}</p><div class="export-actions"><a class="export-button" href="#enquiry">{E(d['quote'])} ↗</a><a href="/assets/catalogues/ags-safety-footwear-catalogue.pdf" data-download="safety-catalogue">{E(d['catalogue'])} ↓</a></div></div><figure><img src="{image}" width="960" height="720" fetchpriority="high" alt="{E(image_alt)}"><figcaption>AGS Safety · Kanpur, India</figcaption></figure></section>
<div class="export-wrap">{paragraphs}<section class="export-section"><h2>{E(d['related'] if topic else d['nav'])}</h2><div class="export-grid">{cards}</div><div class="export-actions"><a href="{('/'+locale if locale!='en' else '')+'/products/sj-2703/'}">SJ 2703 · {E(d['range'])} ↗</a></div></section>
<section class="export-section"><h2>{E(d['process'])}</h2><div class="export-process">{process}</div></section>
<section class="export-proof"><img src="/assets/video/posters/floor-stitch-closeup.jpg" width="960" height="540" loading="lazy" alt="{E(image_alt)}"><div><h2>{E(d['proof'])}</h2><p>{E(d['proofText'])}</p><a href="/#videos">{E(d['factory'])} ↗</a></div></section>
<section class="export-section export-specs"><div><h2>{E(d['standards'])}</h2><p>{E(d['standardsText'])}</p></div><div><h2>{E(d['brief'])}</h2><ul>{''.join('<li>'+E(x)+'</li>' for x in d['briefItems'])}</ul></div></section>
<section class="export-section"><h2>{E(d['faq'])}</h2>{faq}</section>
<section class="export-enquiry export-section" id="enquiry"><div><p class="eyebrow">AGS SAFETY · EXPORT</p><h2>{E(d['formTitle'])}</h2><a href="mailto:sales@sicura.in">{E(d['email'])} ↗</a><p><a href="tel:+917572031111">+91 75720 31111</a></p></div>
<form id="exportForm" name="international-enquiry" method="POST" action="https://api.web3forms.com/submit" data-locale="{locale}" data-service="{topic or 'international'}">
<input type="hidden" name="access_key" value="{KEY}"><input type="hidden" name="form-name" value="international-enquiry"><p hidden><label>Leave empty<input name="bot-field" tabindex="-1" autocomplete="off"></label></p><input type="checkbox" name="botcheck" hidden tabindex="-1" aria-hidden="true">
{fields}<div class="full"><button type="submit" class="export-button">{E(d['submit'])} ↗</button><p class="export-privacy">{E(d['privacy'])}</p><p id="exportStatus" role="status" aria-live="polite" data-confirm="{E(d['success'],quote=True)}" data-sending="{E(d['sending'],quote=True)}" data-error="{E(d['error'],quote=True)}"></p></div></form></section></div></main>
<footer class="export-wrap"><p>AGS Safety Equipments India · SICURA · Kanpur, India</p><a href="/contact/">sales@sicura.in · +91 75720 31111</a></footer></body></html>'''
    out = ROOT / url.strip('/') / 'index.html'
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(page)

if __name__ == '__main__':
    for locale in CONTENT:
        write(locale)
        for topic in TOPICS:
            write(locale, topic)
    print('Built 20 export pages in English, Spanish and Portuguese (Portugal/Brazil).')

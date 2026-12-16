from base64 import b64encode
from html import escape,unescape
from html.parser import HTMLParser
import json,mimetypes,posixpath,re
from pathlib import Path
from urllib.parse import urlsplit,urlunsplit
import argparse
src=Path(__file__).resolve().parent/'dist'
parser=argparse.ArgumentParser(description='Build the offline portfolio from dist.')
parser.add_argument('--output', type=Path, default=src.parent.parent/'index.html')
out=parser.parse_args().output.resolve()
files={p.relative_to(src).as_posix():p for p in src.rglob('*') if p.is_file()}
public_pdfs = [name for name, path in files.items() if path.suffix.lower() == '.pdf']
if public_pdfs:
 raise SystemExit("请把 PDF 原件移出 dist，站内仅发布逐页预览。找到的原件：" + ", ".join(public_pdfs))
marks=re.compile(r'@@asset:([^@]+)@@')
referenced_assets=set()
def asset(key):
 assert key in files,key
 referenced_assets.add(key)
 return '@@asset:'+key+'@@'
def converted(value,document):
 ref=urlsplit(value)
 if ref.scheme or ref.netloc or not ref.path:return value
 key=posixpath.normpath(posixpath.join(posixpath.dirname(document),ref.path))
 assert key in files,(document,value,key)
 if key.endswith('.html'):
  return '?p='+key[:-5]+('&'+ref.query if ref.query else '')+('#'+ref.fragment if ref.fragment else '')
 return asset(key)
class BundleHTML(HTMLParser):
 def __init__(self,page):
  super().__init__(convert_charrefs=False);self.page=page;self.parts=[]
 def handle_starttag(self,tag,attrs):
  arr=['<',tag]
  for key,value in attrs:
   if value is None:arr.extend([' ',key]);continue
   if (tag,key) in [('script','src'),('link','href')] and urlsplit(value).scheme=='' and value.endswith(('.js','.css')):
    value=posixpath.normpath(posixpath.join(posixpath.dirname(self.page),value))
    assert value in files
    key='data-offline-script' if tag=='script' else 'data-offline-style'
   elif key in ['src','href','action','poster']:value=converted(value,self.page)
   arr.extend([' ',key,'="',escape(value,quote=True),'"'])
  self.parts.append(''.join(arr)+'>')
 def handle_startendtag(self,t,a):
  # Keep SVG shapes as siblings when the serialized page is parsed again.
  self.handle_starttag(t,a)
  self.parts[-1]=self.parts[-1][:-1]+'/>'

 def handle_endtag(self,tag): self.parts.append('</'+tag+'>')
 def handle_data(self,d):self.parts.append(d)
 def handle_entityref(self,n):self.parts.append('&'+n+';')
 def handle_charref(self,n):self.parts.append('&#'+n+';')
 def handle_decl(self,d):self.parts.append('<!'+d+'>')
 def handle_comment(self,d):self.parts.append('<!--'+d+'-->')
pages={};texts={};media={}
for key,p in files.items():
 if p.suffix=='.html':
  parser=BundleHTML(key);parser.feed(p.read_text('utf-8-sig'));parser.close()
  pages[key]=''.join(parser.parts)
 elif p.suffix=='.css':
  s=p.read_text('utf8')
  pat=r'''url\(\s*(["']?)([^)"']+)\1\s*\)'''
  texts[key]=re.sub(pat,lambda m:'url("'+converted(m[2].strip(),key)+'")',s)
 elif p.suffix=='.js':
  s=p.read_text('utf8')
  if key=='site.js':
   assert s.count('const root = new URL(".", script.src);')==1 and s.count('new URL(path,root).href')==1
   s=s.replace('  const script = document.currentScript;\n','')
   s=s.replace('  const root = new URL(".", script.src);','''  function localPage(ref) {
    const [page, fragment] = ref.split("#");
    return "?p="+page.replace(/\\.html$/, "")+(fragment ? "#"+fragment : "");
  }''').replace('new URL(path,root).href','localPage(path)')
  elif key=='concert-data.js':
   raw=json.loads(s.split(' = ',1)[1].rstrip(';\n'))
   for x in raw['photos']:
    for field in ['src','thumb']:asset(x[field])
   s='window.concertArchive = '+json.dumps(raw,ensure_ascii=False,separators=(',',':'))+';'
  texts[key]=s
for key,p in files.items():
 if p.suffix in {'.html','.css','.js'}:continue
 # Only ship media reached from a page, a stylesheet or the concert archive.
 if key not in referenced_assets:continue
 mime={'.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg','.woff2':'font/woff2'}.get(p.suffix) or mimetypes.guess_type(key)[0]
 if not mime:raise ValueError('Unknown asset type: '+key)
 media[key]=[mime,b64encode(p.read_bytes()).decode('ascii')]
pack=json.dumps({'pages':pages,'texts':texts,'media':media},ensure_ascii=True,separators=(',',':')).replace('<','\\u003c')
bootstrap=r"""(() => {
  "use strict";
  const bundle = JSON.parse(document.getElementById("portfolio-bundle").textContent);
  const assetUrls = new Map();
  function assetUrl(key) {
    if (!assetUrls.has(key)) {
      const [type, encoded] = bundle.media[key];
      let bytes;
      if (typeof Uint8Array.fromBase64 === 'function') {
        bytes = Uint8Array.fromBase64(encoded);
      } else {
        const raw = atob(encoded);
        bytes = new Uint8Array(raw.length);
        for(let i=0; i<raw.length; ++i) bytes[i] = raw.charCodeAt(i);
      }
      delete bundle.media[key];
      assetUrls.set(key,URL.createObjectURL(new Blob([bytes],{type})));
    }
    return assetUrls.get(key);
  }
  const expand = text => text.replace(/@@asset:([^@]+)@@/g, (_,key) => assetUrl(key));
  const request = new URLSearchParams(location.search).get("p");
  const file = request && !request.endsWith(".html") ? request + ".html" : request;
  const page = Object.hasOwn(bundle.pages, file) ? file : "index.html";
  const parsed = new DOMParser().parseFromString(expand(bundle.pages[page]), "text/html");
  for (const link of parsed.querySelectorAll("[data-offline-style]")) {
    const style = parsed.createElement("style");
    if (link.media) style.media = link.media;
    style.textContent = expand(bundle.texts[link.dataset.offlineStyle]);
    link.replaceWith(style);
  }
  const scripts = [...parsed.querySelectorAll("script")].filter(el => !el.type || /^(?:text|application)\/javascript$/.test(el.type)).map(el => {
    const key = el.dataset.offlineScript;
    const task = {key,code:key ? expand(bundle.texts[key]) : el.textContent, deferred:el.defer};
    el.remove();
    return task;
  });
  document.documentElement.lang = parsed.documentElement.lang || "zh-CN";
  document.head.replaceChildren(...parsed.head.childNodes);
  document.body.replaceWith(parsed.body);
  for (const {code,key} of scripts.sort((a,b) => Number(a.deferred)-Number(b.deferred))) {
    const script=document.createElement("script");
    script.textContent=code;
    document.body.append(script);
    // The archive keeps file keys until a print or the photo viewer needs them.
    if (key === 'concert-data.js') {
      for (const photo of window.concertArchive.photos) {
        for (const field of ['src','thumb']) {
          const file = photo[field];
          Object.defineProperty(photo, field, {enumerable:true, get:() => assetUrl(file)});
        }
      }
    }
  }
  if(location.hash.length>1) {
    const target=document.getElementById(decodeURIComponent(location.hash.slice(1)));
    if(target) requestAnimationFrame(()=>target.scrollIntoView());
  }
})();"""
# Keep the outgoing page visible until the embedded archive can mount the next document.
payload='<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>吴世杰的个人作品集</title><link rel="expect" blocking="render" href="#offline-start"><style>@media (prefers-reduced-motion:no-preference){@view-transition{navigation:auto}}</style></head><body><noscript>请在浏览器中开启 JavaScript 以浏览此离线作品集。</noscript><script type="application/json" id="portfolio-bundle">'+pack+'</script><script id="offline-start">'+bootstrap+'</script></body></html>'
stage=out.with_suffix('.html.part');stage.write_text(payload,encoding='utf8');stage.replace(out)
print(f'{out.stat().st_size:,} bytes; {len(pages)} pages; {len(texts)} scripts/styles; {len(media)} image assets')

from pathlib import Path
import gzip,base64,argparse,shutil
parser=argparse.ArgumentParser(description="Prepare the complete Partwise build for Sites static hosting.")
parser.add_argument('--source',default='dist')
parser.add_argument('--output',default='hosted-dist')
args=parser.parse_args()
src=Path(args.source).resolve();r=Path(args.output).resolve()
if not (src/'app.html').is_file():raise SystemExit('Run npm run build first.')
if r.exists():raise SystemExit('Choose an empty output path to avoid retaining stale files.')
shutil.copytree(src,r,ignore=shutil.ignore_patterns('source.zip'))
wrapper='''<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Partwise guide</title><body><p id="loading">Opening guide…</p><script id="guide-data" type="application/octet-stream">PAYLOAD</script><script>(async()=>{try{const bytes=Uint8Array.from(atob(document.getElementById('guide-data').textContent),c=>c.charCodeAt(0));const html=await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).text();document.open();document.write(html);document.close()}catch(e){document.getElementById('loading').textContent='This guide needs a browser with DecompressionStream support. The complete guide is also included in the downloadable PWA.'}})()</script></body></html>'''
for folder in [p for p in r.iterdir() if p.is_dir() and (p/'search-index.json').exists()]:
 for p in folder.rglob('*'):
  if not p.is_file():continue
  original=(src/p.relative_to(r)).read_bytes()
  content=wrapper.replace('PAYLOAD',base64.b64encode(gzip.compress(original,mtime=0)).decode()).encode() if p.suffix=='.html' else original
  temp=p.with_name(p.name+'.new');temp.write_bytes(content);temp.replace(p)
for p in [*(r/'whats-new').glob('*.json'),*[p for p in (r/'fonts').rglob('*') if p.is_file()]]:
 temp=p.with_name(p.name+'.new');temp.write_bytes(gzip.compress(p.read_bytes(),mtime=0));temp.replace(p)
# Content decoding is explicit, because this static host doesn't apply _headers.
(r/'hosted-assets.js').write_text('''(()=>{
const original=window.fetch.bind(window);
window.fetch=async(...args)=>{
 const url=new URL(args[0] instanceof Request?args[0].url:args[0],location.href);
 const response=await original(...args);
 if(url.origin===location.origin&&/^\\/(fonts|whats-new)\\//.test(url.pathname)&&url.pathname.endsWith('.json')&&response.ok){
  const bytes=new Uint8Array(await response.arrayBuffer());
  const headers=new Headers(response.headers);headers.delete('content-encoding');headers.delete('content-length');
  const body=bytes[0]===31&&bytes[1]===139?new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip')):bytes;
  return new Response(body,{status:response.status,statusText:response.statusText,headers});
 }
 return response;
};
document.addEventListener('click',e=>{
 const anchor=e.target.closest?.('a');
 if(anchor&&new URL(anchor.href,location.href).pathname==='/source.zip')anchor.href='https://github.com/mariogmazza/partwise/releases/download/v1.0.0/Partwise-1.0.0-source.zip';
},true);
})();\n''')
for name in ['app.html','studio.html']:
 p=r/name;data=p.read_text();temp=p.with_name(p.name+'.new');temp.write_text(data.replace('</head>','<script src="/hosted-assets.js"></script></head>'));temp.replace(p)
for name in ['index.html','licenses.html']:
 p=r/name;data=p.read_text();temp=p.with_name(p.name+'.new');temp.write_text(data.replace('href="/source.zip"','href="https://github.com/mariogmazza/partwise/releases/download/v1.0.0/Partwise-1.0.0-source.zip"').replace('href="./source.zip"','href="https://github.com/mariogmazza/partwise/releases/download/v1.0.0/Partwise-1.0.0-source.zip"'));temp.replace(p)
p=r/'sw.js';data=p.read_text();temp=p.with_name(p.name+'.new');temp.write_text(data.replace("const id='partwise-'","const id='partwise-hosted2-'").replace('const app=[','const app=["./hosted-assets.js",'));temp.replace(p)
(r/'_headers').write_text('')
(r/'_redirects').write_text('')
size=sum(p.stat().st_size for p in r.rglob('*') if p.is_file())
if size>256*2**20:raise SystemExit('Hosted build exceeds the 256 MiB limit. Review the generated assets.')
print('Prepared complete hosted build at',r,'with',round(size/2**20,2),'MiB.')

from pathlib import Path
import re,json
root=Path('dist')
prefix='/partwise/'
names=[p.name for p in root.iterdir()]+['sw.js']
pattern=re.compile(r'(?<=["\x27`(=])/('+ '|'.join(re.escape(n) for n in sorted(set(names),key=len,reverse=True))+r')(?=[/"\x27`)?#\s])')
for p in root.rglob('*'):
 if p.is_file() and p.suffix in {'.html','.js','.css','.json','.txt','.webmanifest'}:
  try:s=p.read_text()
  except UnicodeDecodeError:continue
  s=pattern.sub(lambda m:prefix+m[1],s)
  p.write_text(s)
# Keep the full corresponding source available to visitors without GitHub access.
print('Prepared Partwise for https://mariogmazza.github.io/partwise/')

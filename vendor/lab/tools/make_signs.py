import os as _os, subprocess as _sp, json as _json, base64 as _b64
ROOT = _os.path.dirname(_os.path.dirname(_os.path.abspath(__file__)))
# Builds src/signs.html: the Signs — Channel Letters helper page (the OpenSign3D builder,
# ported in tools/signs/), with its JS bundled against JumpStart's vendored three and
# the 8 bundled sign fonts embedded as base64. Regenerate from the repository root:
#   uv run --no-project python tools/make_signs.py   (needs node_modules/.bin/esbuild from `npm ci`)
s = open(ROOT + '/tools/signs-source.html').read()
assert '/*SIGNS_JSZIP*/' in s and '/*SIGNS_FONTS*/' in s and '/*SIGNS_JS*/' in s
esbuild = ROOT + '/node_modules/.bin/esbuild'
bundle = _sp.run([esbuild, 'tools/signs/main.js', '--bundle', '--format=iife', '--minify',
                  '--legal-comments=eof', '--target=es2020',
                  '--alias:three=' + ROOT + '/third_party/three/build/three.module.js',
                  '--alias:three/addons=' + ROOT + '/tools/signs/addons',
                  '--alias:opentype.js=' + ROOT + '/third_party/opentype.js/dist/opentype.module.js'],
                 cwd=ROOT, capture_output=True, text=True)
if bundle.returncode != 0:
    raise SystemExit('esbuild failed:\n' + bundle.stderr)
js = bundle.stdout.replace('</script', '<\\/script')
zipjs = open(ROOT + '/tools/signs/jszip.min.js').read().replace('</script', '<\\/script')
fonts = {}
fdir = ROOT + '/tools/signs/fonts'
for f in sorted(_os.listdir(fdir)):
    fonts[f] = _b64.b64encode(open(_os.path.join(fdir, f), 'rb').read()).decode()
s = s.replace('/*SIGNS_JSZIP*/', zipjs, 1).replace('/*SIGNS_FONTS*/', _json.dumps(fonts), 1).replace('/*SIGNS_JS*/', js, 1)
open(ROOT + '/src/signs.html', 'w').write(s)
print('written', len(s))

import re
#!/usr/bin/env python3
"""Build the deployable static site into work/dist and zip it to work/dist.zip.

  python3 tools/build.py            # app shell only (reuses dist/data from the last data build)
  python3 tools/build.py --data     # also rebuild question data (≈2 min)

Requires node (esbuild is installed in app/node_modules via `npm i`).
"""
import hashlib, json, os, re, shutil, subprocess, sys, zipfile

HERE = os.path.dirname(os.path.abspath(__file__))
APP = os.path.dirname(HERE)
WORK = os.path.dirname(APP)
SRC = os.path.join(APP, 'src')
DIST = os.path.join(WORK, 'dist')
VENDOR = os.path.join(APP, 'vendor')


def run(cmd, **kw):
    print('$', ' '.join(cmd))
    subprocess.run(cmd, check=True, **kw)


def main():
    if '--data' in sys.argv or not os.path.exists(os.path.join(DIST, 'data', 'index.json')):
        run([sys.executable, '-u', os.path.join(HERE, 'build_data.py'), DIST])
        optimize_images()

    # clean everything except data/
    os.makedirs(DIST, exist_ok=True)
    for name in os.listdir(DIST):
        if name == 'data':
            continue
        p = os.path.join(DIST, name)
        shutil.rmtree(p) if os.path.isdir(p) else os.remove(p)

    # static files
    for name in ('index.html', 'manifest.webmanifest'):
        shutil.copy(os.path.join(SRC, name), DIST)
    shutil.copytree(os.path.join(SRC, 'icons'), os.path.join(DIST, 'icons'))

    # JS bundle + CSS (esbuild, minified)
    esb = os.path.join(APP, 'node_modules', '.bin', 'esbuild')
    run([esb, os.path.join(SRC, 'js', 'app.js'), '--bundle', '--format=esm', '--minify', '--target=es2020,chrome90,safari14,firefox90',
         '--outfile=' + os.path.join(DIST, 'js', 'app.js'), '--legal-comments=none'])
    run([esb, os.path.join(SRC, 'css', 'app.css'), '--minify',
         '--outfile=' + os.path.join(DIST, 'css', 'app.css')])

    # fonts
    os.makedirs(os.path.join(DIST, 'fonts'), exist_ok=True)
    shutil.copy(os.path.join(VENDOR, 'inter', 'files', 'inter-latin-wght-normal.woff2'), os.path.join(DIST, 'fonts'))
    shutil.copy(os.path.join(VENDOR, 'inter', 'LICENSE'), os.path.join(DIST, 'fonts', 'Inter-LICENSE.txt'))

    # KaTeX css + woff2 fonts only
    kd = os.path.join(DIST, 'vendor', 'katex')
    os.makedirs(os.path.join(kd, 'fonts'), exist_ok=True)
    css = open(os.path.join(VENDOR, 'katex', 'dist', 'katex.min.css')).read()
    css = re.sub(r',url\(fonts/[^)]+\.woff\) format\("woff"\)', '', css)
    css = re.sub(r',url\(fonts/[^)]+\.ttf\) format\("truetype"\)', '', css)
    open(os.path.join(kd, 'katex.min.css'), 'w').write(css)
    for f in os.listdir(os.path.join(VENDOR, 'katex', 'dist', 'fonts')):
        if f.endswith('.woff2'):
            shutil.copy(os.path.join(VENDOR, 'katex', 'dist', 'fonts', f), os.path.join(kd, 'fonts'))
    shutil.copy(os.path.join(VENDOR, 'katex', 'LICENSE'), os.path.join(kd, 'LICENSE.txt'))

    # service worker
    data_version = json.load(open(os.path.join(DIST, 'data', 'index.json')))['version']
    pre = ['./', 'index.html', 'manifest.webmanifest', 'js/app.js', 'css/app.css', 'fonts/inter-latin-wght-normal.woff2',
           'vendor/katex/katex.min.css', 'data/index.json', 'data/mjx.svg']
    pre += ['icons/' + f for f in sorted(os.listdir(os.path.join(DIST, 'icons')))]
    pre += ['vendor/katex/fonts/' + f for f in sorted(os.listdir(os.path.join(kd, 'fonts')))]
    h = hashlib.sha1()
    for p in pre:
        fp = os.path.join(DIST, p) if p != './' else os.path.join(DIST, 'index.html')
        h.update(open(fp, 'rb').read())
    build = h.hexdigest()[:10]
    # version the app shell URLs so a stale cache can never pair old code with new data
    ip = os.path.join(DIST, 'index.html'); ih = open(ip).read()
    ih = re.sub(r'(href="css/app\.css)(\?v=[0-9a-f]+)?"', r'\1?v=' + build + '"', ih)
    ih = re.sub(r'(src="js/app\.js)(\?v=[0-9a-f]+)?"', r'\1?v=' + build + '"', ih)
    open(ip, 'w').write(ih)
    pre = [('js/app.js?v=' + build) if x == 'js/app.js' else ('css/app.css?v=' + build) if x == 'css/app.css' else x for x in pre]
    sw = open(os.path.join(SRC, 'sw.js')).read()
    sw = sw.replace("'__BUILD__'", json.dumps(build)).replace("'__DATA__'", json.dumps(data_version))
    sw = sw.replace('__PRECACHE__', json.dumps(pre))
    open(os.path.join(DIST, 'sw.js'), 'w').write(sw)

    shutil.copy(os.path.join(APP, 'deploy', 'htaccess'), os.path.join(DIST, '.htaccess'))

    # zip
    zp = os.path.join(WORK, 'dist.zip')
    if os.path.exists(zp):
        os.remove(zp)
    n = 0
    with zipfile.ZipFile(zp, 'w', zipfile.ZIP_DEFLATED, compresslevel=9) as z:
        for root, _, files in os.walk(DIST):
            for f in sorted(files):
                if f == 'stats.json':
                    continue
                full = os.path.join(root, f)
                z.write(full, os.path.relpath(full, DIST))
                n += 1
    print('build', build, 'data', data_version, 'files', n, 'zip MB', round(os.path.getsize(zp) / 1e6, 2))


def optimize_images():
    from PIL import Image
    d = os.path.join(DIST, 'data', 'img')
    if not os.path.isdir(d):
        return
    saved = 0
    for f in os.listdir(d):
        p = os.path.join(d, f)
        try:
            im = Image.open(p)
            before = os.path.getsize(p)
            changed = False
            if im.width > 1200:
                im = im.resize((1200, round(im.height * 1200 / im.width)), Image.LANCZOS)
                changed = True
            tmp = p + '.tmp'
            fmt = 'PNG' if f.endswith('.png') else 'JPEG'
            if fmt == 'PNG':
                im.save(tmp, 'PNG', optimize=True)
            else:
                im.convert('RGB').save(tmp, 'JPEG', quality=85, optimize=True)
            if os.path.getsize(tmp) < before:
                saved += before - os.path.getsize(tmp)
                os.replace(tmp, p)
            else:
                os.remove(tmp)
        except Exception as e:
            print('image skip', f, e)
    print('images optimized, saved KB', saved // 1024)


if __name__ == '__main__':
    main()

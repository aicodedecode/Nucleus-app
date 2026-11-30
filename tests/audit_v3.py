"""v3 audit: responsive sweep, click-everything crawl, link check, axe-core, tap targets.

  python3 tests/audit_v3.py sweep     every route x 7 viewports: horizontal overflow, clipped text, bottom-bar overlap
  python3 tests/audit_v3.py crawl     click every button on every route (mobile + desktop), visit every internal link
  python3 tests/audit_v3.py axe       axe-core (wcag2a/aa) on main routes, light and dark, mobile and desktop
  python3 tests/audit_v3.py taps      controls smaller than 44x44 px

Writes tests/audit-<name>.json and prints a summary. Seeds progress from tests/fixtures/progress-returning.json.
"""
import asyncio, json, os, sys, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from serve import ensure_server
from playwright.async_api import async_playwright

BASE = 'http://localhost:8765/'
HERE = os.path.dirname(os.path.abspath(__file__))
FX = json.load(open(os.path.join(HERE, 'fixtures', 'progress-returning.json')))
FX['active'] = None
RID = FX['tests'][-1]['id']
VIEWPORTS = {
    '360x640': dict(viewport={'width': 360, 'height': 640}, is_mobile=True, has_touch=True, device_scale_factor=2),
    '390x844': dict(viewport={'width': 390, 'height': 844}, is_mobile=True, has_touch=True, device_scale_factor=2),
    '412x915': dict(viewport={'width': 412, 'height': 915}, is_mobile=True, has_touch=True, device_scale_factor=2),
    '768x1024': dict(viewport={'width': 768, 'height': 1024}, is_mobile=True, has_touch=True, device_scale_factor=2),
    '1280x800': dict(viewport={'width': 1280, 'height': 800}),
    '1440x900': dict(viewport={'width': 1440, 'height': 900}),
    '844x390': dict(viewport={'width': 844, 'height': 390}, is_mobile=True, has_touch=True, device_scale_factor=2),
}
ROUTES = ['welcome', 'start', '', 'pyq/neet', 'pyq/jee-main?s=mathematics', 'pyq/neet/physics/current-electricity',
          'pyq/neet/physics/current-electricity/0', 'pyq/jee-main/mathematics/3d-geometry/0', 'pyq/jee-adv/physics/geometrical-optics/0',
          'pyq/cbse12/mathematics/matrices/0', 'bookmarks', 'tests', 'tests?tab=years', 'tests?tab=chapters',
          'instructions?id=mock%3Aneet%3A1', 'custom-test', f'result/{RID}', f'review/{RID}/1', 'dash', 'dash?exam=neet',
          'profile', 'no/such/page', 'test']


async def seeded(p, kw, fx=FX, dark=False):
    b = await p.chromium.launch()
    ctx = await b.new_context(**kw, color_scheme='dark' if dark else 'light', accept_downloads=True)
    page = await ctx.new_page()
    errs, fails = [], []
    page.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
    page.on('pageerror', lambda e: errs.append('pageerror: ' + str(e)))
    page.on('requestfailed', lambda r: fails.append(r.url + ' ' + (r.failure or '')))
    page.on('response', lambda r: fails.append(f'{r.status} {r.url}') if r.status >= 400 else None)
    await page.goto(BASE + '#/welcome')
    await page.wait_for_selector('.landing')
    await page.evaluate("""(d) => new Promise((res) => { const r = indexedDB.open('nucleus-pyq', 1);
      r.onupgradeneeded = () => r.result.createObjectStore('kv');
      r.onsuccess = () => { const tx = r.result.transaction('kv', 'readwrite'); tx.objectStore('kv').put(d, 'progress'); tx.oncomplete = () => res(true); }; })""", fx)
    await page.reload()
    await page.wait_for_selector('.landing')
    return b, ctx, page, errs, fails


async def open_route(page, r):
    await page.goto(BASE + '#/' + r)
    await page.wait_for_function("!document.querySelector('#view[aria-busy]') && !document.querySelector('#view .loading')", timeout=30000)
    await page.wait_for_timeout(500)


LAYOUT_JS = """() => {
  const W = innerWidth, sw = document.documentElement.scrollWidth;
  const problems = [];
  // text or controls that do not fit their own box and are not inside a scroller or an ellipsis
  for (const el of document.querySelectorAll('#view button, #view a, #view .chip, #view .pill, #view .tab, #view h1, #view h2, #view h3, #view b, #view .tile-v, #view .badge, #view small, #view span, .run-top *, .tabbar a')) {
    const r = el.getBoundingClientRect();
    if (!r.width || !r.height) continue;
    const cs = getComputedStyle(el);
    if (cs.textOverflow === 'ellipsis' || el.matches('.sr-only') || !(el.textContent || '').trim() || el.closest('.qhtml, .snippet, .scroll-x, .tw, .m, svg, .chart, .tbl-wrap, .katex')) continue;
    if (el.scrollWidth > el.clientWidth + 2 && el.clientWidth > 0 && cs.overflowX !== 'auto' && cs.display !== 'inline') problems.push(['clip', el.tagName + '.' + (typeof el.className === 'string' ? el.className.split(' ')[0] : ''), (el.textContent || '').trim().slice(0, 40), el.scrollWidth, el.clientWidth]);
    if (r.right > W + 1 && !el.closest('.scroll-x')) problems.push(['offscreen', el.tagName + '.' + (typeof el.className === 'string' ? el.className.split(' ')[0] : ''), (el.textContent || '').trim().slice(0, 40), Math.round(r.right)]);
  }
  // fixed bottom bar must not cover the end of the page
  window.scrollTo(0, document.documentElement.scrollHeight);
  const bar = document.querySelector('.tabbar');
  let overlap = null;
  if (bar && getComputedStyle(bar).display !== 'none') {
    const top = bar.getBoundingClientRect().top;
    const page = document.querySelector('#view .page, #view .landing, #view .onb, #view .runner');
    if (page) {
      const kids = [...page.querySelectorAll(':scope > *')].filter((k) => getComputedStyle(k).position !== 'fixed' && k.getBoundingClientRect().height > 0);
      const last = kids[kids.length - 1];
      if (last && last.getBoundingClientRect().bottom > top + 1 && !last.matches('.qnav.sticky, .instr-go')) overlap = [last.className, Math.round(last.getBoundingClientRect().bottom), Math.round(top)];
    }
  }
  window.scrollTo(0, 0);
  return { W, sw, problems: problems.slice(0, 8), overlap };
}"""


async def sweep(p):
    out = {}
    for name, kw in VIEWPORTS.items():
        b, ctx, page, errs, fails = await seeded(p, kw)
        for r in ROUTES:
            await open_route(page, r)
            res = await page.evaluate(LAYOUT_JS)
            key = f'{name} #{r}'
            bad = res['sw'] > res['W'] or res['W'] != kw['viewport']['width'] or res['problems'] or res['overlap']
            if bad:
                out[key] = res
                print('ISSUE', key, json.dumps(res)[:400], flush=True)
        # the runner (needs a running test)
        await open_route(page, 'instructions?id=mock%3Aneet%3A3')
        await page.check('[data-agree]')
        await page.click('[data-begin]')
        await page.wait_for_selector('.runner [data-q] .qtext', timeout=60000)
        await page.wait_for_timeout(400)
        res = await page.evaluate(LAYOUT_JS)
        if res['sw'] > res['W'] or res['W'] != kw['viewport']['width'] or res['problems']:
            out[f'{name} #test'] = res
            print('ISSUE', name, '#test', json.dumps(res)[:400], flush=True)
        if errs:
            out[f'{name} console'] = errs[:10]
            print('ERRORS', name, errs[:5])
        real_fails = [f for f in fails if 'localhost' in f and 'favicon' not in f]
        if real_fails:
            out[f'{name} failed requests'] = real_fails[:10]
            print('FAILED', name, real_fails[:5])
        print('done', name, flush=True)
        await b.close()
    return out


SKIP_BTN = '[data-import], [data-begin], [data-start], [data-drill], [data-exit], [data-submit]'


async def crawl(p):
    out = {'errors': [], 'failed': [], 'notfound_links': [], 'clicked': 0}
    links = set()
    for name in ['390x844', '1280x800']:
        b, ctx, page, errs, fails = await seeded(p, VIEWPORTS[name])
        for r in ROUTES[:-2]:
            await open_route(page, r)
            for h in await page.evaluate("[...document.querySelectorAll('a[href^=\"#/\"]')].map(a => a.getAttribute('href'))"):
                links.add(h)
            n = await page.evaluate(f"[...document.querySelectorAll('#view button:not({SKIP_BTN})')].filter(b => b.offsetParent && !b.disabled).length")
            for i in range(min(n, 40)):
                await open_route(page, r)
                before = len(errs)
                try:
                    ok = await page.evaluate(f"""(i) => {{ const bs = [...document.querySelectorAll('#view button:not({SKIP_BTN})')].filter(b => b.offsetParent && !b.disabled); if (!bs[i]) return false; bs[i].click(); return true; }}""", i)
                    if ok:
                        out['clicked'] += 1
                        await page.wait_for_timeout(250)
                        for _ in range(2):
                            if await page.locator('dialog[open]').count():
                                await page.keyboard.press('Escape')
                                await page.wait_for_timeout(150)
                except Exception as e:
                    out['errors'].append([name, r, i, 'exception ' + str(e)[:200]])
                if len(errs) > before:
                    out['errors'].append([name, r, i, errs[before:]])
                    print('ERR', name, r, i, errs[before:], flush=True)
            print('crawled', name, r, n, flush=True)
        out['failed'] += [f for f in fails if 'localhost' in f]
        await b.close()
    # every internal link resolves (no not-found page, no error)
    b, ctx, page, errs, fails = await seeded(p, VIEWPORTS['390x844'])
    for h in sorted(links):
        if h.startswith('#/test'):
            continue
        await open_route(page, h[2:])
        if await page.locator('.nf').count():
            out['notfound_links'].append(h)
            print('NOTFOUND', h, flush=True)
    out['links_checked'] = len(links)
    out['errors'] += [['links', e] for e in errs]
    await b.close()
    return out


AXE = open(os.path.join(HERE, 'vendor', 'axe.min.js')).read()
AXE_ROUTES = ['welcome', 'start', '', 'pyq/neet', 'pyq/neet/physics/current-electricity', 'pyq/neet/physics/current-electricity/0',
              'tests', 'instructions?id=mock%3Aneet%3A1', 'custom-test', f'result/{RID}', f'review/{RID}/1', 'dash', 'profile', 'bookmarks', 'no/such']


async def axe(p):
    out = {}
    for name, dark in [('390x844', False), ('390x844', True), ('1280x800', False), ('1280x800', True)]:
        b, ctx, page, errs, fails = await seeded(p, VIEWPORTS[name], dark=dark)
        routes = AXE_ROUTES + ['__runner']
        for r in routes:
            if r == '__runner':
                await open_route(page, 'instructions?id=mock%3Aneet%3A4')
                await page.check('[data-agree]')
                await page.click('[data-begin]')
                await page.wait_for_selector('.runner [data-q] .qtext', timeout=60000)
                await page.click('[data-opt="A"]')
                await page.wait_for_timeout(600)
            else:
                await open_route(page, r)
            await page.wait_for_timeout(400)  # let draw-in animations finish
            await page.add_script_tag(content=AXE)
            res = await page.evaluate("""() => axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21aa'] }, resultTypes: ['violations'] })
              .then(r => r.violations.filter(v => v.impact === 'serious' || v.impact === 'critical').map(v => ({ id: v.id, impact: v.impact, n: v.nodes.length, help: v.help, nodes: v.nodes.slice(0, 4).map(n => [n.target.join(' '), (n.failureSummary || '').slice(0, 220)]) })))""")
            if res:
                out[f'{name} {"dark" if dark else "light"} #{r}'] = res
                for v in res:
                    print('AXE', name, 'dark' if dark else 'light', r, v['id'], v['impact'], v['n'], v['nodes'][:2], flush=True)
        await b.close()
    return out


async def taps(p):
    out = {}
    for name in ['390x844', '1280x800']:
        b, ctx, page, errs, fails = await seeded(p, VIEWPORTS[name])
        for r in ROUTES:
            await open_route(page, r)
            small = await page.evaluate("""() => [...document.querySelectorAll('a[href], button, input:not([type=hidden]), select, [role=tab], [role=radio], [role=switch], [tabindex="0"]')]
              .filter(el => el.offsetParent || el.closest('.tabbar'))
              .filter(el => !el.closest('p, li > small, .qhtml, .opt-body, .sol, .chart, .crumbs, .foot-contact, .tile-s') || el.matches('button'))
              .map(el => { const r = el.getBoundingClientRect(); const lab = el.closest('label'); const lr = lab ? lab.getBoundingClientRect() : r; return [el.tagName + (el.className && typeof el.className === 'string' ? '.' + el.className.split(' ')[0] : ''), (el.textContent || el.getAttribute('aria-label') || '').trim().slice(0, 30), Math.round(Math.max(r.width, lr.width)), Math.round(Math.max(r.height, lr.height))]; })
              .filter(x => x[2] > 0 && (x[2] < 44 || x[3] < 44))""")
            if small:
                out[f'{name} #{r}'] = small[:12]
                print('SMALL', name, r, small[:6], flush=True)
        await b.close()
    return out


async def main(what):
    ensure_server()
    t0 = time.time()
    async with async_playwright() as p:
        res = await {'sweep': sweep, 'crawl': crawl, 'axe': axe, 'taps': taps}[what](p)
    json.dump(res, open(os.path.join(HERE, f'audit-{what}.json'), 'w'), indent=1)
    print('SUMMARY', what, 'issues' if res else 'clean', len(res) if isinstance(res, dict) else '', round(time.time() - t0), 's', flush=True)


if __name__ == '__main__':
    asyncio.run(main(sys.argv[1] if len(sys.argv) > 1 else 'sweep'))

"""Screenshots for the v3 review: mobile 390x844 and desktop 1280x800, light and dark.

  python3 tests/screens_v3.py [mobile|desktop] [light|dark]     (default: all four combinations)
Writes work/screens/v3/<device>-<nn>-<screen>-<theme>.png. Progress comes from tests/fixtures/progress-returning.json.
"""
import asyncio, json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from serve import ensure_server
from playwright.async_api import async_playwright

BASE = 'http://localhost:8765/'
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(os.path.dirname(HERE), 'screens', 'v3')
FX = json.load(open(os.path.join(HERE, 'fixtures', 'progress-returning.json')))
FX['active'] = None
FX['prefs']['exam'] = 'neet'
RID = FX['tests'][1]['id']  # NEET Full Mock 1
DEV = {
    'mobile': dict(viewport={'width': 390, 'height': 844}, is_mobile=True, has_touch=True, device_scale_factor=2),
    'desktop': dict(viewport={'width': 1280, 'height': 800}, device_scale_factor=1),
}


async def ready(page):
    await page.wait_for_function("!document.querySelector('#view[aria-busy]') && !document.querySelector('#view .loading')", timeout=60000)
    await page.wait_for_function("!document.querySelector('[data-cu]:not(.cu-done)')", timeout=5000)
    await page.wait_for_timeout(700)


async def run(p, dev, theme):
    b = await p.chromium.launch()
    ctx = await b.new_context(**DEV[dev], color_scheme=theme)
    page = await ctx.new_page()
    errs = []
    page.on('pageerror', lambda e: errs.append(str(e)))
    fx = json.loads(json.dumps(FX))
    fx['prefs']['theme'] = theme
    await page.goto(BASE + '#/welcome')
    await page.wait_for_selector('.landing')
    await page.evaluate("""(d) => new Promise((res) => { localStorage.setItem('nucleus-theme', d.prefs.theme); const r = indexedDB.open('nucleus-pyq', 1);
      r.onupgradeneeded = () => r.result.createObjectStore('kv');
      r.onsuccess = () => { const tx = r.result.transaction('kv', 'readwrite'); tx.objectStore('kv').put(d, 'progress'); tx.oncomplete = () => res(true); }; })""", fx)
    await page.reload()
    await page.wait_for_selector('.landing')
    shots = [
        ('01-landing', 'welcome', None),
        ('02-home', '', None),
        ('03-chapters', 'pyq/neet?s=physics', None),
        ('04-pyq-list', 'pyq/neet/physics/current-electricity', None),
        ('05-question', 'pyq/neet/physics/current-electricity/3', 'answer'),
        ('06-tests', 'tests?exam=neet&tab=mocks', None),
        ('07-instructions', 'instructions?id=mock%3Aneet%3A2', None),
        ('09-result', f'result/{RID}', None),
        ('10-dashboard', 'dash?exam=neet', None),
        ('11-profile', 'profile', None),
        ('12-not-found', 'nope', None),
    ]
    for name, route, extra in shots:
        await page.goto(BASE + '#/' + route)
        await ready(page)
        if extra == 'answer':
            opts = await page.locator('[data-opt]').count()
            if opts:
                await page.click('[data-opt="B"]')
                await page.wait_for_timeout(400)
                await page.evaluate("scrollTo(0, 0)")
        await page.screenshot(path=os.path.join(OUT, f'{dev}-{name}-{theme}.png'))
        if name in ('02-home', '10-dashboard', '09-result') and dev == 'mobile':
            await page.screenshot(path=os.path.join(OUT, f'{dev}-{name}-full-{theme}.png'), full_page=True)
    # runner
    await page.goto(BASE + '#/instructions?id=mock%3Aneet%3A2')
    await ready(page)
    await page.check('[data-agree]')
    await page.click('[data-begin]')
    await page.wait_for_selector('.runner [data-q] .qtext', timeout=60000)
    for i in range(3):
        await page.click('[data-opt="B"]')
        await page.click('[data-next]')
    await page.click('[data-mark]')
    await page.wait_for_timeout(700)
    await page.screenshot(path=os.path.join(OUT, f'{dev}-08-runner-{theme}.png'))
    if dev == 'mobile':
        await page.click('[data-palette]')
        await page.wait_for_selector('dialog .pal')
        await page.wait_for_timeout(400)
        await page.screenshot(path=os.path.join(OUT, f'{dev}-08b-palette-{theme}.png'))
        await page.keyboard.press('Escape')
    await page.click('[data-submit]')
    await page.wait_for_selector('dialog .kv')
    await page.wait_for_timeout(400)
    await page.screenshot(path=os.path.join(OUT, f'{dev}-08c-submit-dialog-{theme}.png'))
    await b.close()
    return errs


async def main(args):
    ensure_server()
    os.makedirs(OUT, exist_ok=True)
    devs = [a for a in args if a in DEV] or list(DEV)
    themes = [a for a in args if a in ('light', 'dark')] or ['light', 'dark']
    async with async_playwright() as p:
        for d in devs:
            for t in themes:
                errs = await run(p, d, t)
                print('shots', d, t, 'errors', errs, flush=True)


if __name__ == '__main__':
    asyncio.run(main(sys.argv[1:]))

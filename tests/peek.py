"""Quick visual pass: python3 tests/peek.py <width> <height> <out-prefix> <route> [<route> ...]
A route of "@profile" seeds a demo profile first. Prints console errors."""
import asyncio, sys, os
sys.path.insert(0, os.path.dirname(__file__))
from serve import ensure_server
from playwright.async_api import async_playwright

BASE = 'http://localhost:8765/'


async def main():
    ensure_server()
    w, h, pre = int(sys.argv[1]), int(sys.argv[2]), sys.argv[3]
    routes = sys.argv[4:]
    errs = []
    async with async_playwright() as p:
        b = await p.chromium.launch()
        mob = w < 600
        ctx = await b.new_context(viewport={'width': w, 'height': h}, device_scale_factor=2 if mob else 1, is_mobile=mob, has_touch=mob)
        page = await ctx.new_page()
        page.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
        page.on('pageerror', lambda e: errs.append(str(e)))
        await page.goto(BASE + '#/welcome')
        await page.wait_for_timeout(800)
        for i, r in enumerate(routes):
            if r == '@profile':
                await page.evaluate('''() => new Promise((res) => { const q = indexedDB.open('nucleus-pyq', 1); q.onupgradeneeded = () => q.result.createObjectStore('kv'); q.onsuccess = () => { const tx = q.result.transaction('kv', 'readwrite'); const st = tx.objectStore('kv'); const g = st.get('progress'); g.onsuccess = () => { const d = g.result || {v:2, attempts:{}, bookmarks:{}, tests:[], active:null, days:{}, last:null, prefs:{exam:'neet', theme:'system', goal:20}}; d.profile = {name:'Riya Sharma', cls:'Class 12', batch:'NEET 2027 Morning', city:'Delhi', roll:'', phone:''}; d.prefs.exam = d.prefs.exam || 'neet'; st.put(d, 'progress'); }; tx.oncomplete = () => res(true); }; })''')
                await page.reload()
                await page.wait_for_timeout(500)
                continue
            if r.startswith('@dark'):
                await page.evaluate("localStorage.setItem('nucleus-theme','dark'); document.documentElement.dataset.theme='dark'")
                continue
            await page.goto(BASE + '#/' + r)
            await page.wait_for_timeout(1800)
            name = f'{pre}-{i:02d}.png'
            await page.screenshot(path=name, full_page='--fold' not in sys.argv)
            print('shot', name, r, 'innerWidth', await page.evaluate('innerWidth'))
        await b.close()
    print('ERRORS', len(errs))
    for e in errs:
        print('  ', e[:300])

asyncio.run(main())

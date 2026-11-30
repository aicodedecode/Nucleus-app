import asyncio, sys, json
sys.path.insert(0, 'tests')
from serve import ensure_server
from playwright.async_api import async_playwright
MOB = dict(viewport={'width': 390, 'height': 844}, device_scale_factor=2, is_mobile=True, has_touch=True)
async def main(url, w=390, h=844):
    ensure_server()
    async with async_playwright() as p:
        b = await p.chromium.launch()
        ctx = await b.new_context(**dict(MOB, viewport={'width': w, 'height': h}))
        page = await ctx.new_page()
        page.on('console', lambda m: print('console', m.type, m.text) if m.type == 'error' else None)
        page.on('pageerror', lambda e: print('pageerror', e))
        await page.goto('http://localhost:8765/#/welcome'); await page.wait_for_selector('.landing')
        await page.evaluate("""() => new Promise(r => { const q = indexedDB.open('nucleus-pyq', 1); q.onupgradeneeded = () => q.result.createObjectStore('kv'); q.onsuccess = () => { const tx = q.result.transaction('kv','readwrite'); tx.objectStore('kv').put({v:2, profile:{name:'Test User', cls:'Class 12'}, prefs:{exam:'jee-main', theme:'light', goal:20}, attempts:{}, bookmarks:{}, tests:[], days:{}, reports:{}}, 'progress'); tx.oncomplete = () => r(); }; })""")
        await page.goto('http://localhost:8765/' + url); await page.reload(); await page.wait_for_timeout(2500)
        r = await page.evaluate("""() => { const W = screen.width; const out = []; for (const el of document.querySelectorAll('body *')) { const r = el.getBoundingClientRect(); if (r.right > W + 1 && r.width > 0) { let p = el.parentElement, clipped = false; while (p) { const cs = getComputedStyle(p); if (/(auto|scroll|hidden|clip)/.test(cs.overflowX) && p.getBoundingClientRect().right <= W + 1) { clipped = true; break; } p = p.parentElement; } if (!clipped) out.push([el.tagName, el.className && el.className.baseVal !== undefined ? el.className.baseVal : el.className, Math.round(r.right)]); } } return [W, document.documentElement.scrollWidth, out.slice(0, 12)]; }""")
        print(json.dumps(r))
        await page.screenshot(path='/tmp/probe.png')
        await b.close()
asyncio.run(main(sys.argv[1], *[int(x) for x in sys.argv[2:]]))

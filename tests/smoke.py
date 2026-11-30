import asyncio, sys, json
from playwright.async_api import async_playwright
BASE='http://localhost:8765/'
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch()
        ctx=await b.new_context(viewport={'width':390,'height':844}, device_scale_factor=2, is_mobile=True, has_touch=True)
        page=await ctx.new_page()
        errs=[]
        page.on('console', lambda m: errs.append(('console',m.type,m.text)) if m.type in ('error','warning') else None)
        page.on('pageerror', lambda e: errs.append(('pageerror',str(e))))
        await page.goto(BASE); await page.wait_for_timeout(1500)
        await page.screenshot(path='../screens/_home0.png')
        print(errs)
        await b.close()
asyncio.run(main())

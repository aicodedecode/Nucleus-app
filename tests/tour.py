import asyncio, sys
from playwright.async_api import async_playwright
BASE='http://localhost:8765/'
W=int(sys.argv[1]) if len(sys.argv)>1 else 390
H=int(sys.argv[2]) if len(sys.argv)>2 else 844
PFX=sys.argv[3] if len(sys.argv)>3 else 'm'
SHOTS=[
 ('home','#/'),
 ('pyq-neet','#/pyq/neet'),
 ('list-neet-phys','#/pyq/neet/physics/current-electricity'),
 ('q-neet-phys','#/pyq/neet/physics/current-electricity/0'),
 ('q-neet-chem','#/pyq/neet/chemistry/general-principles-of-organic-chemistry/3'),
 ('list-jee-math','#/pyq/jee-main/mathematics/matrices-and-determinants'),
 ('q-jee-math','#/pyq/jee-main/mathematics/matrices-and-determinants/0'),
 ('q-jee-math2','#/pyq/jee-main/mathematics/3d-geometry/5'),
 ('q-jee-adv','#/pyq/jee-adv/mathematics/probability/2'),
 ('q-cbse12-math','#/pyq/cbse12/mathematics/continuity-and-differentiability/1'),
 ('q-cbse12-mat','#/pyq/cbse12/mathematics/matrices/0'),
 ('q-cbse10','#/pyq/cbse10/maths/quadratic-equations/0'),
 ('tests','#/tests'),
 ('dash','#/dash'),
 ('settings','#/settings'),
]
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch()
        mobile = W<600
        ctx=await b.new_context(viewport={'width':W,'height':H}, device_scale_factor=2 if mobile else 1, is_mobile=mobile, has_touch=mobile)
        page=await ctx.new_page()
        errs=[]
        page.on('console', lambda m: errs.append((m.type,m.text)) if m.type in ('error','warning') else None)
        page.on('pageerror', lambda e: errs.append(('pageerror',str(e))))
        await page.goto(BASE); await page.wait_for_timeout(800)
        only=set(sys.argv[4].split(',')) if len(sys.argv)>4 else None
        for name,h in SHOTS:
            if only and name not in only: continue
            await page.goto(BASE+h); await page.wait_for_timeout(1200)
            # page-level horizontal overflow check
            ov=await page.evaluate('document.documentElement.scrollWidth - window.innerWidth')
            full = name.startswith('q-') or name in ('tests','dash','home')
            await page.screenshot(path=f'screens/_{PFX}-{name}.png', full_page=full)
            print(name,'overflow',ov)
        print('ERRORS',errs)
        await b.close()
asyncio.run(main())

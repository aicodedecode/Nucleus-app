"""End-to-end test of the built app (work/dist) served at http://localhost:8765/.
Run:  python3 tests/e2e.py   (from work/)
Exits non-zero on the first failed check; prints a summary of every check otherwise.
"""
import asyncio, json, os, sys, urllib.request
from playwright.async_api import async_playwright

BASE = 'http://localhost:8765/'
SHOT = 'screens/'
RESULTS = []
ERRORS = []
PHASE = ['online']


def check(cond, msg):
    RESULTS.append(('PASS' if cond else 'FAIL', msg))
    print(('PASS ' if cond else 'FAIL ') + msg, flush=True)
    if not cond:
        raise SystemExit('check failed: ' + msg)


_opener = urllib.request.build_opener(urllib.request.ProxyHandler({}))


def get(path):
    return json.load(_opener.open(BASE + path))


def chapter_qs(e, s, c):
    ix = get('data/index.json')
    ch = [x for x in [y for y in ix['exams'] if y['id'] == e][0]['subjects'] if x['id'] == s][0]
    ch = [x for x in ch['chapters'] if x['id'] == c][0]
    out = []
    for n in range(ch['c']):
        out += get(f'data/q/{e}/{s}/{c}.{n}.json')
    return out


async def progress(page):
    await page.wait_for_timeout(450)  # store writes are debounced by 250 ms
    return await page.evaluate('''() => new Promise((res) => {
      const r = indexedDB.open('nucleus-pyq', 1);
      r.onsuccess = () => { const g = r.result.transaction('kv').objectStore('kv').get('progress'); g.onsuccess = () => res(g.result || null); };
      r.onerror = () => res(null);
    })''')


async def set_progress(page, data):
    await page.evaluate('''(d) => new Promise((res) => {
      const r = indexedDB.open('nucleus-pyq', 1);
      r.onsuccess = () => { const tx = r.result.transaction('kv', 'readwrite'); tx.objectStore('kv').put(d, 'progress'); tx.oncomplete = () => res(true); };
    })''', data)


def watch(page, tag):
    page.on('console', lambda m: ERRORS.append((tag + '/' + PHASE[0], m.type, m.text)) if m.type == 'error' else None)
    page.on('pageerror', lambda e: ERRORS.append((tag, 'pageerror', str(e))))


async def wait_q(page):
    await page.wait_for_selector('[data-q] .qtext', timeout=15000)
    await page.wait_for_timeout(300)


async def math_ok(page, scope='[data-q]'):
    """Every MathJax <use> must resolve to a glyph and draw with a non-zero box."""
    return await page.evaluate('''(scope) => {
      const root = document.querySelector(scope);
      const uses = [...root.querySelectorAll('.m use')];
      const bad = uses.filter(u => { const id = (u.getAttribute('href') || '').slice(1); const el = document.getElementById(id); if (!el) return true; const b = u.getBBox(); return (b.width === 0 && b.height === 0) && (el.getAttribute('d') || '') !== ''; });
      const katex = root.querySelectorAll('.katex').length;
      return { uses: uses.length, bad: bad.length, katex };
    }''', scope)


async def page_overflow(page):
    return await page.evaluate('document.documentElement.scrollWidth - window.innerWidth')


async def main():
    os.makedirs(SHOT, exist_ok=True)
    async with async_playwright() as p:
        # route the browser through the sandbox proxy (if any) so remote question figures load like in production
        px = os.environ.get('HTTPS_PROXY') or os.environ.get('https_proxy') or os.environ.get('HTTP_PROXY') or os.environ.get('http_proxy')
        kw = {}
        if px:
            from urllib.parse import urlparse
            u = urlparse(px)
            prx = {'server': f'{u.scheme}://{u.hostname}:{u.port}', 'bypass': 'localhost,127.0.0.1'}
            if u.username:
                prx['username'] = u.username
                prx['password'] = u.password or ''
            kw['proxy'] = prx
        b = await p.chromium.launch(**kw)
        ctx = await b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, is_mobile=True, has_touch=True)
        page = await ctx.new_page()
        watch(page, 'mobile')

        # ---------------------------------------------------------------- boot + SW
        await page.goto(BASE)
        await page.wait_for_selector('.home')
        sw = await page.evaluate('navigator.serviceWorker.ready.then(r => !!r.active)')
        check(sw, 'service worker installed and active')
        await page.reload()
        ctl = await page.evaluate('!!navigator.serviceWorker.controller')
        check(ctl, 'page is controlled by the service worker after reload')
        manifest = await page.evaluate("fetch('manifest.webmanifest').then(r => r.json())")
        check(any(i['purpose'] == 'maskable' for i in manifest['icons']) and manifest['display'] == 'standalone', 'manifest is installable (standalone, maskable icon)')

        # ---------------------------------------------------------------- home: pick exam
        await page.click('[data-exam="neet"]')
        await page.wait_for_selector('text=Browse NEET PYQs by chapter')
        check(await page.locator('.seg-b.on').inner_text() == 'NEET', 'home: exam picker selects NEET')
        await page.screenshot(path=SHOT + '01-home-mobile.png', full_page=True)

        # ---------------------------------------------------------------- practice: MCQ wrong + right
        qs = chapter_qs('neet', 'physics', 'current-electricity')
        await page.goto(BASE + '#/pyq/neet/physics/current-electricity/0')
        await wait_q(page)
        q0 = qs[0]
        wrong = [L for L in 'ABCD' if L != q0['k']][0]
        await page.click(f'[data-opt="{wrong}"]')
        await page.wait_for_selector('.fb.bad')
        check(await page.locator(f'[data-opt="{q0["k"]}"].key').count() == 1, 'practice: wrong answer shows incorrect feedback and highlights the key')
        check(await page.locator(f'[data-opt="{wrong}"].bad').count() == 1, 'practice: chosen wrong option marked')
        check(await page.locator('[data-retry]').is_visible(), 'practice: Try again visible after answering')
        await page.click('[data-act="reveal"]')
        await page.wait_for_selector('.sol')
        check(await page.locator('.sol .qhtml').count() >= 1, 'practice: solution revealed')
        await page.screenshot(path=SHOT + '02-neet-answered-mobile.png', full_page=True)
        await page.click('[data-bm]')
        await page.wait_for_timeout(200)
        check(await page.get_attribute('[data-bm]', 'aria-pressed') == 'true', 'practice: bookmark toggles on')
        # next via swipe
        box = await page.locator('[data-q]').bounding_box()
        await page.dispatch_event('[data-q] .qtext', 'touchstart', {'touches': [{'identifier': 1, 'clientX': 330, 'clientY': box['y'] + 60}], 'changedTouches': [{'identifier': 1, 'clientX': 330, 'clientY': box['y'] + 60}]})
        await page.dispatch_event('[data-q] .qtext', 'touchend', {'touches': [], 'changedTouches': [{'identifier': 1, 'clientX': 120, 'clientY': box['y'] + 64}]})
        await page.wait_for_timeout(300)
        pos = await page.locator('[data-pos]').inner_text()
        check(pos.startswith('Question 2'), 'practice: swipe left moves to next question (' + pos + ')')
        q1 = qs[1]
        await page.click(f'[data-opt="{q1["k"]}"]')
        await page.wait_for_selector('.fb.ok')
        check(True, 'practice: correct answer shows correct feedback')
        prog = await progress(page)
        a0 = prog['attempts'].get('neet:' + q0['id'])
        a1 = prog['attempts'].get('neet:' + q1['id'])
        check(a0 and a0['r'] == 'w' and a1 and a1['r'] == 'c', 'storage: attempts saved to IndexedDB with verdicts')
        check(prog['days'] and sum(prog['days'].values()) == 2, 'storage: activity day count updated')
        # retry keeps first-try result
        await page.click('[data-prev]')
        await wait_q(page)
        await page.click('[data-retry]')
        await page.click(f'[data-opt="{q0["k"]}"]')
        await page.wait_for_selector('.fb.ok')
        prog = await progress(page)
        a0 = prog['attempts']['neet:' + q0['id']]
        check(a0['r'] == 'c' and a0['f'] == 'w' and a0['n'] == 2, 'practice: retry records new result but keeps first-try for accuracy')

        # ---------------------------------------------------------------- list filters
        await page.goto(BASE + '#/pyq/neet/physics/current-electricity')
        await page.wait_for_selector('.qlist .qi')
        await page.click('[data-status="done"]')
        await page.wait_for_timeout(200)
        check(await page.locator('.qlist .qi').count() == 2, 'list: Attempted filter shows the 2 answered questions')
        await page.click('[data-status="bm"]')
        await page.wait_for_timeout(200)
        check(await page.locator('.qlist .qi').count() == 1, 'list: Bookmarked filter shows 1')
        await page.click('[data-status="wrong"]')
        await page.wait_for_timeout(200)
        check(await page.locator('.qlist .qi').count() == 0, 'list: Incorrect filter empty after the retry was answered correctly')
        await page.click('[data-status=""]')
        word = [w for w in q0['q'].replace('<', ' <').split() if w.isalpha() and len(w) > 6][0]
        await page.fill('[data-f="q"]', word)
        await page.wait_for_timeout(450)
        n = await page.locator('.qlist .qi').count()
        check(1 <= n < len(qs), f'list: search "{word}" narrows the list ({n})')
        await page.fill('[data-f="q"]', '')
        await page.wait_for_timeout(400)
        await page.screenshot(path=SHOT + '03-list-mobile.png')

        # ---------------------------------------------------------------- JEE Main math rendering + numerical
        jq = chapter_qs('jee-main', 'mathematics', 'matrices-and-determinants')
        idx = next(i for i, q in enumerate(jq) if q['t'] == 'int' and q.get('k'))
        await page.goto(BASE + f'#/pyq/jee-main/mathematics/matrices-and-determinants/{idx}')
        await wait_q(page)
        m = await math_ok(page)
        check(m['uses'] > 0 and m['bad'] == 0, f'JEE: MathJax glyphs resolve and render ({m["uses"]} glyphs)')
        await page.fill('[data-int]', jq[idx]['k'])
        await page.click('[data-act="check"]')
        await page.wait_for_selector('.fb.ok')
        check(True, 'JEE: numerical answer checked correct')
        check(await page_overflow(page) <= 0, 'JEE: no page-level horizontal overflow')
        await page.screenshot(path=SHOT + '04-jee-main-math-mobile.png', full_page=True)

        # wide math must scroll inside itself
        wide = None
        for c in ['3d-geometry', 'matrices-and-determinants']:
            cq = chapter_qs('jee-main', 'mathematics', c)
            for i, q in enumerate(cq[:120]):
                if 'width="' in q['q']:
                    import re
                    ws = [float(x) for x in re.findall(r'<svg[^>]*?width="([\d.]+)ex"', q['q'])]
                    if ws and max(ws) > 48:
                        wide = (c, i)
                        break
            if wide:
                break
        if wide:
            await page.goto(BASE + f'#/pyq/jee-main/mathematics/{wide[0]}/{wide[1]}')
            await wait_q(page)
            await page.wait_for_timeout(300)
            info = await page.evaluate('''() => { const w = document.querySelector('[data-q] .m.wide, [data-q] .m.fit'); if (!w) return null; const card = document.querySelector('[data-q]').getBoundingClientRect(); const r = w.getBoundingClientRect(); return { cls: w.className, sw: w.scrollWidth, cw: w.clientWidth, ov: getComputedStyle(w).overflowX, inside: r.right <= card.right + 1 }; }''')
            check(info and info['inside'] and (info['ov'] == 'auto' or 'fit' in info['cls']), f'wide math scrolls inside itself or is scaled to fit, never past the card {info}')
            check(await page_overflow(page) <= 0, 'wide math: page itself does not scroll sideways')
            await page.screenshot(path=SHOT + '05-wide-math-mobile.png')

        # JEE Advanced multi-correct
        aq = chapter_qs('jee-adv', 'mathematics', 'probability')
        mi = next((i for i, q in enumerate(aq) if q['t'] == 'mcqm' and q.get('k') and len(q['k']) > 1), None)
        if mi is not None:
            await page.goto(BASE + f'#/pyq/jee-adv/mathematics/probability/{mi}')
            await wait_q(page)
            for L in aq[mi]['k']:
                await page.click(f'[data-opt="{L}"]')
            await page.click('[data-act="check"]')
            await page.wait_for_selector('.fb.ok')
            check(True, f'JEE Adv: multi-correct ({aq[mi]["k"]}) graded correct')
            await page.screenshot(path=SHOT + '06-jee-adv-mcqm-mobile.png', full_page=True)

        # CBSE 12 math + subjective self-mark
        cq = chapter_qs('cbse12', 'mathematics', 'matrices')
        await page.goto(BASE + '#/pyq/cbse12/mathematics/matrices/0')
        await wait_q(page)
        m = await math_ok(page)
        check(m['uses'] > 0 and m['bad'] == 0, f'CBSE 12: math renders ({m["uses"]} glyphs)')
        await page.screenshot(path=SHOT + '07-cbse12-math-mobile.png', full_page=True)
        si = next(i for i, q in enumerate(cq) if q['t'] == 'subj' and q.get('s'))
        await page.goto(BASE + f'#/pyq/cbse12/mathematics/matrices/{si}')
        await wait_q(page)
        await page.click('[data-act="reveal"]')
        await page.wait_for_selector('.sol')
        m = await math_ok(page)
        check(m['bad'] == 0, 'CBSE 12: solution math renders')
        await page.click('[data-self="g"]')
        await page.wait_for_timeout(200)
        prog = await progress(page)
        check(prog['attempts']['cbse12:' + cq[si]['id']]['r'] == 'g', 'subjective: self-mark "got it" saved')
        await page.screenshot(path=SHOT + '08-cbse12-solution-mobile.png', full_page=True)

        # NEET KaTeX
        nq = chapter_qs('neet', 'physics', 'alternating-current')
        ki = next(i for i, q in enumerate(nq) if 'katex' in q['q'])
        await page.goto(BASE + f'#/pyq/neet/physics/alternating-current/{ki}')
        await wait_q(page)
        m = await math_ok(page)
        err = await page.locator('.katex-error').count()
        check(m['katex'] > 0 and err == 0, f'NEET: KaTeX math renders ({m["katex"]} expressions)')
        fonts_ok = await page.evaluate("document.fonts.check('16px KaTeX_Main')")
        check(fonts_ok, 'NEET: KaTeX fonts loaded locally')
        await page.screenshot(path=SHOT + '09-neet-katex-mobile.png', full_page=True)

        # ---------------------------------------------------------------- tests: build, run, resume, submit
        await page.goto(BASE + '#/tests?exam=neet&preset=chapter-quiz')
        await page.wait_for_selector('dialog.dlg')
        await page.click('dialog [data-ch="physics/current-electricity"]')
        await page.click('dialog button[value="done"]')
        await page.wait_for_timeout(200)
        await page.fill('[data-n]', '5')
        await page.dispatch_event('[data-n]', 'change')
        await page.fill('[data-min]', '10')
        await page.dispatch_event('[data-min]', 'change')
        await page.wait_for_timeout(200)
        await page.uncheck('[data-fresh]')
        await page.click('[data-start]')
        await page.wait_for_selector('.runner [data-q] .qtext')
        check(await page.locator('[data-timer]').inner_text() != '--:--', 'runner: timer running')
        prog = await progress(page)
        act = prog['active']
        check(act and len(act['qs']) == 5 and all(r.get('k') for r in act['qs']), 'runner: active test saved with 5 keyed questions')
        keys = [r['k'] for r in act['qs']]
        # Q1 correct, Q2 wrong, Q3 mark only, Q4 correct + mark, Q5 skip
        await page.click(f'[data-opt="{keys[0]}"]')
        await page.click('[data-next]')
        await page.click(f'[data-opt="{[L for L in "ABCD" if L != keys[1]][0]}"]')
        await page.click('[data-next]')
        await page.click('[data-mark]')  # marks Q3 and moves to Q4
        await page.click(f'[data-opt="{keys[3]}"]')
        await page.click('[data-mark]')  # marks Q4 and moves to Q5
        await page.wait_for_timeout(300)
        await page.screenshot(path=SHOT + '10-runner-mobile.png')
        await page.click('[data-palette]')
        await page.wait_for_selector('dialog .pal')
        st = await page.evaluate("[...document.querySelectorAll('dialog .pq')].map(b => b.className.split(' ')[1])")
        check(st == ['a', 'a', 'm', 'am', 'v'], f'palette states answered/marked/visited correct {st}')
        await page.screenshot(path=SHOT + '11-palette-mobile.png')
        await page.click('dialog button[value="close"]')
        # resume after reload
        t_before = await page.locator('[data-timer]').inner_text()
        await page.reload()
        await page.wait_for_selector('.runner [data-q] .qtext')
        st2 = await page.evaluate("[...document.querySelectorAll('.pal-grid .pq, dialog .pq')].length")
        prog = await progress(page)
        check(prog['active'] and prog['active']['ans'].get('0') == keys[0] and prog['active']['marked'].get('3') == 1, 'resume: answers and marks survive a reload')
        check((await page.locator('.run-qh h2').inner_text()).startswith('Question 5'), 'resume: returns to the current question')
        # submit
        await page.click('[data-submit]')
        await page.wait_for_selector('dialog .kv')
        txt = await page.locator('dialog .kv').inner_text()
        check('Answered\n3' in txt or 'Answered\t3' in txt or '3' in txt.split('Not answered')[0], 'submit dialog shows counts')
        await page.click('dialog button[value="ok"]')
        await page.wait_for_selector('.score-card')
        score = await page.locator('.score-big').inner_text()
        check(score.replace(' ', '').startswith('7/20'), f'result: score +4 +4 -1 = 7 / 20 (got {score!r})')
        await page.screenshot(path=SHOT + '12-result-mobile.png', full_page=True)
        rq = await page.locator('.pal-grid.review .pq').evaluate_all('els => els.map(e => e.className.split(" ")[1])')
        check(rq == ['r-c', 'r-w', 'r-u', 'r-c', 'r-u'], f'result: per-question verdicts {rq}')
        await page.click('.pal-grid.review .pq >> nth=1')
        await page.wait_for_selector('.qcard .fb.bad')
        check(await page.locator('.sol').count() == 1, 'review: incorrect question shows key and solution')
        await page.screenshot(path=SHOT + '13-review-mobile.png', full_page=True)

        # ---------------------------------------------------------------- JEE Main mock scheme: numerical wrong = 0
        await page.goto(BASE + '#/tests?exam=jee-main&preset=jee-main-mock')
        await page.wait_for_selector('[data-start]')
        await page.click('[data-start]')
        await page.wait_for_selector('.runner [data-q] .qtext', timeout=60000)
        prog = await progress(page)
        act = prog['active']
        types = [r['t'] for r in act['qs']]
        check(len(act['qs']) == 75 and types.count('int') == 15, f'JEE Main mock: 75 questions incl. 15 numerical ({types.count("int")})')
        m = await math_ok(page, '.run-q')
        check(m['bad'] == 0, 'JEE Main mock: math renders in runner')
        # answer first MCQ correctly, first numerical wrongly
        first_int = types.index('int')
        await page.click(f'[data-opt="{act["qs"][0]["k"]}"]')
        # jump via palette
        await page.click('[data-palette]')
        await page.click(f'dialog [data-go="{first_int}"]')
        await page.wait_for_selector('[data-int]')
        await page.fill('[data-int]', '123456')
        await page.wait_for_timeout(200)
        await page.screenshot(path=SHOT + '14-runner-jee-mobile.png')
        await page.click('[data-submit]')
        await page.click('dialog button[value="ok"]')
        await page.wait_for_selector('.score-card')
        score = await page.locator('.score-big').inner_text()
        check(score.replace(' ', '').startswith('4/300'), f'JEE Main: +4 for MCQ, 0 for wrong numerical (got {score!r})')

        # ---------------------------------------------------------------- auto-submit on load (time ran out while away)
        await page.goto(BASE + '#/tests?exam=neet&preset=chapter-quiz')
        await page.wait_for_selector('dialog.dlg')
        await page.click('dialog [data-ch="physics/current-electricity"]')
        await page.click('dialog button[value="done"]')
        await page.fill('[data-n]', '3')
        await page.dispatch_event('[data-n]', 'change')
        await page.click('[data-start]')
        await page.wait_for_selector('.runner [data-q] .qtext')
        prog = await progress(page)
        await page.click(f'[data-opt="{prog["active"]["qs"][0]["k"]}"]')
        await page.wait_for_timeout(300)
        await page.goto(BASE + '#/')
        prog = await progress(page)
        prog['active']['endsAt'] = 1000
        await set_progress(page, prog)
        await page.reload()  # fresh document reads the edited store
        await page.wait_for_selector('.home')
        await page.goto(BASE + '#/test')
        await page.wait_for_selector('.score-card', timeout=15000)
        import time as _t
        txt = await page.locator('.score-main').inner_text()
        check('auto-submitted' in txt and (await page.locator('.score-big').inner_text()).replace(' ', '').startswith('4/12'), 'auto-submit on load when time already ran out, answers kept')

        # ---------------------------------------------------------------- auto-submit by timer (fake clock)
        # the fake clock is context-wide, so it gets its own context
        b2 = await p.chromium.launch()
        cctx = await b2.new_context(viewport={'width': 390, 'height': 844}, is_mobile=True, has_touch=True)
        page2 = await cctx.new_page()
        watch(page2, 'clock')
        await page2.clock.install()
        await page2.goto(BASE + '#/tests?exam=neet&preset=chapter-quiz')
        await page2.wait_for_selector('dialog.dlg')
        await page2.click('dialog [data-ch="physics/current-electricity"]')
        await page2.click('dialog button[value="done"]')
        await page2.fill('[data-n]', '2')
        await page2.dispatch_event('[data-n]', 'change')
        await page2.fill('[data-min]', '1')
        await page2.dispatch_event('[data-min]', 'change')
        await page2.click('[data-start]')
        await page2.wait_for_selector('.runner [data-q] .qtext')
        await page2.clock.fast_forward('00:30')
        await page2.wait_for_timeout(300)
        t30 = await page2.locator('[data-timer]').inner_text()
        await page2.clock.fast_forward('00:35')
        await page2.wait_for_selector('.score-card', timeout=10000)
        check('auto-submitted' in await page2.locator('.score-main').inner_text(), f'auto-submit when the timer reaches zero (timer showed {t30} at 30 s)')
        await cctx.close()
        await b2.close()

        # ---------------------------------------------------------------- dashboard
        pr = await progress(page)
        await page.goto(BASE + '#/dash?exam=all')
        await page.wait_for_selector('.tiles')
        tiles = await page.locator('.tile-v').all_inner_texts()
        check(int(tiles[0].replace(',', '')) >= 8 and tiles[3].strip() == '3', f'dashboard: solved and tests counts update {tiles}')
        check(await page.locator('.chart path.ln1').count() == 1, 'dashboard: test score trend chart drawn')
        await page.screenshot(path=SHOT + '15-dashboard-mobile.png', full_page=True)

        # ---------------------------------------------------------------- home continue + streak
        await page.goto(BASE + '#/')
        await page.wait_for_selector('.home')
        check(await page.locator('text=Continue where you left off').count() == 1, 'home: continue card present')
        streak = (await page.locator('.tile-v').first.inner_text()).split()[0]
        check(streak == '1', 'home: streak is 1 day after practising today')
        await page.click('text=Continue where you left off')
        await wait_q(page)
        check(True, 'home: continue opens the last question')
        await page.goto(BASE + '#/')
        await page.wait_for_selector('.home')
        pr = await progress(page)
        await page.screenshot(path=SHOT + '16-home-progress-mobile.png', full_page=True)

        # ---------------------------------------------------------------- settings: dark theme, export/import, reset
        await page.goto(BASE + '#/settings')
        await page.click('[data-theme="dark"]')
        check(await page.evaluate('document.documentElement.dataset.theme') == 'dark', 'settings: dark theme applies')
        await page.goto(BASE + f'#/pyq/jee-main/mathematics/matrices-and-determinants/{idx}')
        await wait_q(page)
        await page.screenshot(path=SHOT + '17-dark-jee-mobile.png', full_page=True)
        await page.goto(BASE + '#/settings')
        async with page.expect_download() as dl:
            await page.click('[data-export]')
        d = await dl.value
        path = await d.path()
        exported = json.load(open(path))
        check(exported['app'] == 'nucleus-pyq' and len(exported['data']['tests']) == 3, 'settings: export produces a progress JSON')
        await page.click('[data-reset]')
        await page.click('dialog button[value="ok"]')
        await page.wait_for_timeout(300)
        prog = await progress(page)
        check(len(prog['attempts']) == 0 and len(prog['tests']) == 0 and prog['prefs']['theme'] == 'dark', 'settings: reset clears progress, keeps theme')
        await page.set_input_files('[data-import]', path)
        await page.click('dialog button[value="ok"]')
        await page.wait_for_timeout(500)
        prog = await progress(page)
        check(len(prog['tests']) == 3 and len(prog['attempts']) >= 8, 'settings: import restores progress')
        await page.click('[data-theme="system"]')

        # ---------------------------------------------------------------- offline
        await page.goto(BASE + '#/pyq/neet/physics/current-electricity/1')
        await wait_q(page)
        PHASE[0] = 'offline'
        await ctx.set_offline(True)
        await page.reload()
        await wait_q(page)
        check(True, 'offline: app shell and a visited NEET chapter load with no network')
        await page.goto(BASE + f'#/pyq/jee-main/mathematics/matrices-and-determinants/{idx}')
        await wait_q(page)
        m = await math_ok(page)
        check(m['bad'] == 0 and m['uses'] > 0, 'offline: visited JEE chapter renders math (sprite cached)')
        await page.goto(BASE + '#/pyq/jee-main/physics/atoms-and-nuclei')
        await page.wait_for_timeout(1500)
        body = await page.locator('#view').inner_text()
        check('offline' in body.lower(), 'offline: unvisited chapter shows a clear offline message')
        await page.screenshot(path=SHOT + '18-offline-mobile.png')
        await ctx.set_offline(False)
        PHASE[0] = 'online'
        await ctx.close()

        # ---------------------------------------------------------------- desktop 1280x800
        dctx = await b.new_context(viewport={'width': 1280, 'height': 800})
        dp = await dctx.new_page()
        watch(dp, 'desktop')
        await dp.goto(BASE)
        await dp.wait_for_selector('.home')
        await dp.click('[data-exam="jee-main"]')
        await dp.wait_for_timeout(300)
        await dp.screenshot(path=SHOT + '20-home-desktop.png')
        await dp.goto(BASE + '#/pyq/jee-main?s=physics')
        await dp.wait_for_selector('.chlist')
        await dp.screenshot(path=SHOT + '21-chapters-desktop.png')
        await dp.goto(BASE + '#/pyq/jee-main/physics/current-electricity/3')
        await wait_q(dp)
        m = await math_ok(dp)
        check(m['bad'] == 0, 'desktop: JEE physics question renders')
        await dp.wait_for_timeout(2500)
        imgs = await dp.evaluate("[...document.querySelectorAll('[data-q] img')].map(i => i.naturalWidth)")
        check(len(imgs) >= 1 and all(w > 0 for w in imgs) and await dp.locator('.img-fail').count() == 0, f'desktop: remote question figure loads {imgs}')
        await dp.keyboard.press('s')
        await dp.wait_for_selector('.sol')
        await dp.screenshot(path=SHOT + '22-question-desktop.png', full_page=True)
        await dp.goto(BASE + '#/tests?exam=jee-main&preset=jee-main-mock')
        await dp.wait_for_selector('[data-start]')
        await dp.screenshot(path=SHOT + '23-tests-desktop.png', full_page=True)
        await dp.click('[data-start]')
        await dp.wait_for_selector('.runner [data-q] .qtext', timeout=60000)
        await dp.wait_for_selector('[data-pal-d] .pq')
        prog = await progress(dp)
        for i in range(6):
            await dp.click(f'[data-opt="{prog["active"]["qs"][i]["k"]}"]')
            await dp.click('[data-next]')
        await dp.screenshot(path=SHOT + '24-runner-desktop.png')
        await dp.click('[data-submit]')
        await dp.click('dialog button[value="ok"]')
        await dp.wait_for_selector('.score-card')
        check((await dp.locator('.score-big').inner_text()).replace(' ', '').startswith('24/300'), 'desktop: 6 correct = 24 / 300')
        await dp.screenshot(path=SHOT + '25-result-desktop.png', full_page=True)
        await dp.goto(BASE + '#/dash')
        await dp.wait_for_selector('.tiles')
        await dp.screenshot(path=SHOT + '26-dashboard-desktop.png', full_page=True)
        await dp.goto(BASE + '#/pyq/cbse12/mathematics/matrices/0')
        await wait_q(dp)
        await dp.screenshot(path=SHOT + '27-cbse12-desktop.png', full_page=True)
        await dctx.close()
        await b.close()

    print('\nCHECKS', sum(1 for r in RESULTS if r[0] == 'PASS'), 'passed')
    noisy = [e for e in ERRORS if not (e[0].endswith('/offline') and 'Failed to load resource' in e[2])]
    print('CONSOLE ERRORS', len(noisy))
    for e in noisy:
        print('  ', e)
    offline_noise = [e for e in ERRORS if e not in noisy]
    print('expected offline/network noise:', len(offline_noise))
    for e in offline_noise[:40]:
        print('   noise', e[0], e[2][:140])
    if noisy:
        sys.exit(1)


asyncio.run(main())

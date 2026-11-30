"""End-to-end test of the built app (work/dist), v3.

Run everything:   python3 tests/e2e.py            (from work/; serves dist/ on :8765 itself)
Run one phase:    python3 tests/e2e.py m3         (phases share a persistent browser profile, so run them in order)

Phases
  m1  mobile 390x844: landing -> onboarding -> home -> PYQ MCQ-only filter -> practice (answer, retry, bookmark, report)
  m2  mobile: math rendering (JEE MathJax, wide equations, JEE Adv multi-correct, CBSE 12, NEET KaTeX)
  m3  mobile: custom quiz (answer, mark, palette, resume, submit 7/20, review) and NEET full mock via instructions
      (section tabs, palette sheet, submit, result analysis)
  m4  mobile: JEE Main mock marking (numerical no negative), auto-submit on load, auto-submit by timer (fake clock)
  m5  mobile: dashboard charts, home, profile edit, dark mode, export/reset/import, offline
  d1  desktop 1280x800: landing, onboarding, home, chapters, question with remote figure, tests, instructions
  d2  desktop: JEE Main mock runner with palette, result, dashboard, profile, dark mode
  v3  navigation (tabs, back, scroll restore, deep links, not-found), undo toasts, weak-chapter drill, runner keys,
      leave guard, double taps, theme switch mid-test, v2 storage migration, reduced motion, new-user empty states
Fails on the first failed check and on any console error (network noise while deliberately offline excepted).
"""
import asyncio, json, os, re, shutil, sys, time, urllib.request
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from serve import ensure_server
from playwright.async_api import async_playwright

BASE = 'http://localhost:8765/'
WORK = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SHOT = os.path.join(WORK, 'screens') + '/'
STATE = '/tmp/nc-e2e'
RESULTS = []
ERRORS = []
PHASE = ['online']
MOB = dict(viewport={'width': 390, 'height': 844}, device_scale_factor=2, is_mobile=True, has_touch=True)
DESK = dict(viewport={'width': 1280, 'height': 800})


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


def ok_key(q):
    return bool(q.get('k')) and q.get('testable', True) is not False


def is_mcq(q):
    if isinstance(q.get('isMcq'), bool):
        return q['isMcq']
    return q['t'] in ('mcq', 'mcqm') and bool(q.get('o'))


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
    page.on('pageerror', lambda e: ERRORS.append((tag + '/' + PHASE[0], 'pageerror', str(e))))


async def settle(page):
    """Wait for count-up numbers and draw-in animations to finish (they end at the stored value)."""
    await page.wait_for_function("!document.querySelector('[data-cu]:not(.cu-done)')", timeout=5000)
    await page.wait_for_timeout(120)


async def wait_q(page):
    await page.wait_for_selector('[data-q] .qtext', timeout=20000)
    await page.wait_for_timeout(300)


async def math_ok(page, scope='[data-q]'):
    return await page.evaluate('''(scope) => {
      const root = document.querySelector(scope);
      const uses = [...root.querySelectorAll('.m use')];
      const bad = uses.filter(u => { const id = (u.getAttribute('href') || '').slice(1); const el = document.getElementById(id); if (!el) return true; const b = u.getBBox(); return (b.width === 0 && b.height === 0) && (el.getAttribute('d') || '') !== ''; });
      return { uses: uses.length, bad: bad.length, katex: root.querySelectorAll('.katex').length };
    }''', scope)


async def fits(page, w):
    """The layout viewport must stay at the device width (nothing forces sideways zoom or scroll)."""
    return await page.evaluate('[innerWidth, document.documentElement.scrollWidth]') == [w, w]


async def shot(page, name, full=True):
    await page.wait_for_timeout(250)
    await page.screenshot(path=SHOT + name, full_page=full)


def proxy_kw():
    px = os.environ.get('HTTPS_PROXY') or os.environ.get('https_proxy') or os.environ.get('HTTP_PROXY') or os.environ.get('http_proxy')
    if not px:
        return {}
    from urllib.parse import urlparse
    u = urlparse(px)
    prx = {'server': f'{u.scheme}://{u.hostname}:{u.port}', 'bypass': 'localhost,127.0.0.1'}
    if u.username:
        prx['username'] = u.username
        prx['password'] = u.password or ''
    return {'proxy': prx}


async def open_ctx(p, name, kw, fresh=False):
    d = os.path.join(STATE, name)
    if fresh and os.path.exists(d):
        shutil.rmtree(d)
    ctx = await p.chromium.launch_persistent_context(d, **kw, **proxy_kw())
    page = ctx.pages[0] if ctx.pages else await ctx.new_page()
    watch(page, name)
    return ctx, page


# ===================================================================================== m1
async def m1(p):
    ctx, page = await open_ctx(p, 'mobile', MOB, fresh=True)
    ix = get('data/index.json')
    await page.goto(BASE)
    await page.wait_for_selector('.landing')
    check(page.url.endswith('#/welcome'), 'first visit opens the landing page')
    sw = await page.evaluate('navigator.serviceWorker.ready.then(r => !!r.active)')
    check(sw, 'service worker installed and active')
    await page.reload()
    await page.wait_for_selector('.landing')
    check(await page.evaluate('!!navigator.serviceWorker.controller'), 'page is controlled by the service worker after reload')
    manifest = await page.evaluate("fetch('manifest.webmanifest').then(r => r.json())")
    check(any(i['purpose'] == 'maskable' for i in manifest['icons']) and manifest['display'] == 'standalone', 'manifest is installable')
    check(await fits(page, 390), 'landing: no horizontal overflow at 390 px')
    cards = await page.locator('.exam-card').all_inner_texts()
    want = {e['name']: e['n'] for e in ix['exams']}
    ok = len(cards) == len(ix['exams']) and all(f"{want[c.split(chr(10))[0]]:,}" in c for c in cards)
    check(ok, f'landing: exam cards show real question counts from index.json ({len(cards)} cards)')
    body = await page.locator('.landing').inner_text()
    check('nclive.in' in body and '+91 77039 09227' in body and 'Gokalpur' in body, 'landing: footer has website, phone and address')
    total = sum(e['n'] for e in ix['exams'])
    check(f'{total:,}' in body, f'landing: stats band shows the real total ({total:,})')
    await shot(page, 'v2-01-landing-mobile.png', full=False)
    await shot(page, 'v2-01b-landing-full-mobile.png')

    # onboarding
    await page.click('.hero-cta [data-cta]')
    await page.wait_for_selector('.onb [name="name"]')
    check(page.url.endswith('#/start'), 'CTA opens onboarding')
    await page.click('[data-nextstep]')
    check(await page.locator('[data-err="name"]').is_visible(), 'onboarding: name is required')
    await page.fill('[name="name"]', 'Riya Sharma')
    await page.click('[data-nextstep]')
    check(await page.locator('[data-err="cls"]').is_visible(), 'onboarding: class is required')
    await page.click('[data-cls="Class 12"]')
    await page.click('[data-nextstep]')
    await page.wait_for_selector('[data-ex]')
    await page.click('[data-ex="neet"]')
    await page.fill('[name="batch"]', 'NEET 2027 Morning')
    await shot(page, 'v2-02-onboarding-mobile.png', full=False)
    await page.click('[data-nextstep]')
    await page.wait_for_selector('[name="city"]')
    await page.fill('[name="city"]', 'Delhi')
    await page.fill('[name="phone"]', '12345')
    await page.click('[data-nextstep]')
    check(await page.locator('[data-err="phone"]').is_visible(), 'onboarding: invalid phone is rejected')
    await page.fill('[name="phone"]', '98765 43210')
    await page.click('[data-nextstep]')
    await page.wait_for_selector('.home')
    prog = await progress(page)
    pr = prog['profile']
    check(pr['name'] == 'Riya Sharma' and pr['cls'] == 'Class 12' and pr['batch'] == 'NEET 2027 Morning' and pr['city'] == 'Delhi' and prog['prefs']['exam'] == 'neet', 'onboarding: profile saved on device via store.js')
    check('Riya' in await page.locator('.hello h1').inner_text(), 'home: greets the student by name')
    check(await page.locator('.avatar.lg').inner_text() == 'RS', 'home: avatar initials')
    check(await page.locator('.pill.on').first.inner_text() == 'NEET', 'home: target exam is NEET')
    await page.wait_for_selector('.rec .tcard')
    check(await page.locator('.rec .tcard').count() >= 2, 'home: recommended tests listed')
    check(await fits(page, 390), 'home: no horizontal overflow')
    # landing for a returning student
    await page.goto(BASE + '#/welcome')
    await page.wait_for_selector('.landing')
    check('Continue practising' in await page.locator('.ln-nav [data-cta]').inner_text(), 'landing: returning student sees "Continue practising"')

    # PYQ chapter list + MCQ only
    await page.goto(BASE + '#/pyq/jee-main?s=physics')
    await page.wait_for_selector('.chlist .ch')
    n_all = await page.locator('.chlist .ch').count()
    await page.click('[data-mcqonly]')
    await page.wait_for_timeout(200)
    check(await page.get_attribute('[data-mcqonly]', 'aria-checked') == 'true', 'PYQ: MCQ only toggle on')
    href = await page.locator('.chlist .ch >> nth=0').get_attribute('href')
    check(href.endswith('?type=mcqonly'), 'PYQ: chapter links carry the MCQ filter')
    qs = chapter_qs('jee-main', 'physics', 'current-electricity')
    await page.goto(BASE + '#/pyq/jee-main/physics/current-electricity?type=mcqonly')
    await page.wait_for_selector('.qlist .qi')
    check(await page.locator('[data-type="mcqonly"].on').count() == 1, 'list: MCQ only chip active')
    n_mcq = sum(1 for q in qs if is_mcq(q))
    cnt = await page.locator('[data-count]').inner_text()
    check(cnt.startswith(f'{n_mcq:,} of {len(qs):,}'), f'list: MCQ only shows exactly the {n_mcq} option-based questions ({cnt})')
    kinds = await page.locator('.qlist .qi .chip-s').all_inner_texts()
    check(all(k in ('Single correct', 'Multiple correct', 'Assertion–Reason', 'Match the following') for k in kinds), 'list: every listed question is an MCQ')
    await page.click('[data-type="numerical"]') if await page.locator('[data-type="numerical"]').count() else None
    await page.wait_for_timeout(200)
    kinds = await page.locator('.qlist .qi .chip-s').all_inner_texts()
    check(kinds and all(k == 'Numerical' for k in kinds), 'list: Numerical chip shows numerical questions only')
    await page.click('[data-type="mcqonly"]')
    await page.wait_for_timeout(200)
    check(await fits(page, 390), 'list: no horizontal overflow')
    await shot(page, 'v2-04-pyq-mcq-mobile.png', full=False)

    # practice: NEET current electricity
    qs = chapter_qs('neet', 'physics', 'current-electricity')
    i0 = next(i for i in range(len(qs) - 1) if ok_key(qs[i]) and ok_key(qs[i + 1]))
    await page.goto(BASE + f'#/pyq/neet/physics/current-electricity/{i0}')
    await wait_q(page)
    q0 = qs[i0]
    wrong = [L for L in 'ABCD' if L != q0['k']][0]
    await page.click(f'[data-opt="{wrong}"]')
    await page.wait_for_selector('.fb.bad')
    check(await page.locator(f'[data-opt="{q0["k"]}"].key').count() == 1, 'practice: wrong answer shows feedback and highlights the key')
    check(await page.locator('[data-retry]').is_visible(), 'practice: Try again visible')
    await page.click('[data-act="reveal"]')
    await page.wait_for_selector('.sol')
    check(await page.locator('.sol .qhtml').count() >= 1, 'practice: solution panel opens')
    await page.click('[data-bm]')
    await page.wait_for_timeout(200)
    check(await page.get_attribute('[data-bm]', 'aria-pressed') == 'true', 'practice: bookmark toggles on')
    # report an issue
    await page.click('[data-report]')
    await page.wait_for_selector('dialog [name="reason"]')
    await page.check('dialog input[value="figure"]')
    await page.fill('dialog [name="note"]', 'Circuit diagram is cut off')
    await page.click('dialog button[value="save"]')
    await page.wait_for_timeout(300)
    prog = await progress(page)
    rep = prog['reports'].get('neet:' + q0['id'])
    check(rep and rep['reason'] == 'figure' and rep['note'] == 'Circuit diagram is cut off', 'practice: report-issue saved locally')
    check('on' in (await page.get_attribute('[data-report]', 'class')), 'practice: report button shows reported state')
    await page.wait_for_timeout(2700)  # let the toast clear
    await page.evaluate('scrollTo(0, 0)')
    await shot(page, 'v2-05-question-mobile.png', full=False)
    await page.evaluate("document.querySelector('.fb').scrollIntoView({block: 'start'}); scrollBy(0, -80)")
    await shot(page, 'v2-05b-solution-mobile.png', full=False)
    # swipe to next
    box = await page.locator('[data-q]').bounding_box()
    await page.dispatch_event('[data-q] .qtext', 'touchstart', {'touches': [{'identifier': 1, 'clientX': 330, 'clientY': box['y'] + 60}], 'changedTouches': [{'identifier': 1, 'clientX': 330, 'clientY': box['y'] + 60}]})
    await page.dispatch_event('[data-q] .qtext', 'touchend', {'touches': [], 'changedTouches': [{'identifier': 1, 'clientX': 120, 'clientY': box['y'] + 64}]})
    await page.wait_for_timeout(300)
    pos = await page.locator('[data-pos]').inner_text()
    check(pos.startswith(f'Question {i0 + 2}'), 'practice: swipe moves to next question (' + pos + ')')
    q1 = qs[i0 + 1]
    await page.click(f'[data-opt="{q1["k"]}"]')
    await page.wait_for_selector('.fb.ok')
    prog = await progress(page)
    a0, a1 = prog['attempts'].get('neet:' + q0['id']), prog['attempts'].get('neet:' + q1['id'])
    check(a0 and a0['r'] == 'w' and a1 and a1['r'] == 'c', 'storage: attempts saved with verdicts')
    check(a1.get('d') is not None and a1['d'] >= 0, 'storage: time to answer recorded')
    await page.click('[data-prev]')
    await wait_q(page)
    await page.click('[data-retry]')
    await page.click(f'[data-opt="{q0["k"]}"]')
    await page.wait_for_selector('.fb.ok')
    prog = await progress(page)
    a0 = prog['attempts']['neet:' + q0['id']]
    check(a0['r'] == 'c' and a0['f'] == 'w' and a0['n'] == 2, 'practice: retry keeps first-try result for accuracy')

    # list status filters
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
    check(await page.locator('.qlist .qi').count() == 0, 'list: Incorrect filter empty after the retry')
    await page.click('[data-status=""]')
    years = sorted({q['y'] for q in qs if q.get('y')}, reverse=True)
    await page.select_option('[data-f="year"]', str(years[0]))
    await page.wait_for_timeout(250)
    ny = sum(1 for q in qs if str(q.get('y')) == str(years[0]))
    check(await page.locator('.qlist .qi').count() == min(ny, 30), f'list: year filter ({years[0]}: {ny})')
    await page.select_option('[data-f="year"]', '')
    word = [w for w in q0['q'].replace('<', ' <').split() if w.isalpha() and len(w) > 6][0]
    await page.fill('[data-f="q"]', word)
    await page.wait_for_timeout(450)
    n = await page.locator('.qlist .qi').count()
    check(1 <= n < len(qs), f'list: search "{word}" narrows the list ({n})')
    await page.fill('[data-f="q"]', '')
    await ctx.close()


# ===================================================================================== m2
async def m2(p):
    ctx, page = await open_ctx(p, 'mobile', MOB)
    jq = chapter_qs('jee-main', 'mathematics', 'matrices-and-determinants')
    idx = next(i for i, q in enumerate(jq) if q['t'] == 'int' and ok_key(q))
    await page.goto(BASE + f'#/pyq/jee-main/mathematics/matrices-and-determinants/{idx}')
    await wait_q(page)
    m = await math_ok(page)
    check(m['uses'] > 0 and m['bad'] == 0, f'JEE: MathJax glyphs resolve ({m["uses"]})')
    await page.fill('[data-int]', jq[idx]['k'])
    await page.click('[data-act="check"]')
    await page.wait_for_selector('.fb.ok')
    check(await fits(page, 390), 'JEE: numerical answer checked, no overflow')
    await shot(page, 'v2-m-jee-math-mobile.png')
    wide = None
    for c in ['3d-geometry', 'matrices-and-determinants']:
        cq = chapter_qs('jee-main', 'mathematics', c)
        for i, q in enumerate(cq[:120]):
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
        info = await page.evaluate('''() => { const w = document.querySelector('[data-q] .m.wide, [data-q] .m.fit'); if (!w) return null; const card = document.querySelector('[data-q]').getBoundingClientRect(); const r = w.getBoundingClientRect(); return { cls: w.className, ov: getComputedStyle(w).overflowX, inside: r.right <= card.right + 1 }; }''')
        check(info and info['inside'] and (info['ov'] == 'auto' or 'fit' in info['cls']), f'wide math stays inside the card {info}')
        check(await fits(page, 390), 'wide math: page does not scroll sideways')
    aq = chapter_qs('jee-adv', 'mathematics', 'probability')
    mi = next((i for i, q in enumerate(aq) if q['t'] == 'mcqm' and ok_key(q) and len(q['k']) > 1), None)
    if mi is not None:
        await page.goto(BASE + f'#/pyq/jee-adv/mathematics/probability/{mi}')
        await wait_q(page)
        for L in aq[mi]['k']:
            await page.click(f'[data-opt="{L}"]')
        await page.click('[data-act="check"]')
        await page.wait_for_selector('.fb.ok')
        check(True, f'JEE Adv: multi-correct ({aq[mi]["k"]}) graded correct')
    cq = chapter_qs('cbse12', 'mathematics', 'matrices')
    await page.goto(BASE + '#/pyq/cbse12/mathematics/matrices/0')
    await wait_q(page)
    m = await math_ok(page)
    check(m['uses'] > 0 and m['bad'] == 0, f'CBSE 12: math renders ({m["uses"]})')
    si = next(i for i, q in enumerate(cq) if q['t'] == 'subj' and q.get('s'))
    await page.goto(BASE + f'#/pyq/cbse12/mathematics/matrices/{si}')
    await wait_q(page)
    await page.click('[data-act="reveal"]')
    await page.wait_for_selector('.sol')
    check((await math_ok(page))['bad'] == 0, 'CBSE 12: solution math renders')
    await page.click('[data-self="g"]')
    prog = await progress(page)
    check(prog['attempts']['cbse12:' + cq[si]['id']]['r'] == 'g', 'subjective: self-mark saved')
    nq = chapter_qs('neet', 'physics', 'alternating-current')
    ki = next(i for i, q in enumerate(nq) if 'katex' in q['q'])
    await page.goto(BASE + f'#/pyq/neet/physics/alternating-current/{ki}')
    await wait_q(page)
    m = await math_ok(page)
    check(m['katex'] > 0 and await page.locator('.katex-error').count() == 0, f'NEET: KaTeX renders ({m["katex"]})')
    check(await page.evaluate("document.fonts.check('16px KaTeX_Main')"), 'NEET: KaTeX fonts loaded locally')
    await ctx.close()


# ===================================================================================== m3
async def m3(p):
    ctx, page = await open_ctx(p, 'mobile', MOB)
    # custom quiz (old link still works and redirects to the builder)
    await page.goto(BASE + '#/tests?exam=neet&preset=chapter-quiz')
    await page.wait_for_selector('dialog.dlg')
    check('#/custom-test' in page.url, 'old preset link redirects to the custom test builder')
    await page.click('dialog [data-ch="physics/current-electricity"]')
    await page.click('dialog button[value="done"]')
    await page.wait_for_timeout(200)
    await page.fill('[data-n]', '5')
    await page.dispatch_event('[data-n]', 'change')
    await page.fill('[data-min]', '10')
    await page.dispatch_event('[data-min]', 'change')
    await page.uncheck('[data-fresh]')
    await page.click('[data-start]')
    await page.wait_for_selector('.runner [data-q] .qtext')
    check(await page.locator('[data-timer]').inner_text() != '--:--', 'runner: timer running')
    prog = await progress(page)
    act = prog['active']
    check(act and len(act['qs']) == 5 and all(r.get('k') for r in act['qs']), 'runner: active test saved with 5 keyed questions')
    keys = [r['k'] for r in act['qs']]
    await page.click(f'[data-opt="{keys[0]}"]')
    await page.click('[data-next]')
    await page.click(f'[data-opt="{[L for L in "ABCD" if L != keys[1]][0]}"]')
    await page.click('[data-next]')
    await page.click('[data-mark]')
    await page.click(f'[data-opt="{keys[3]}"]')
    await page.click('[data-mark]')
    await page.wait_for_timeout(300)
    await page.click('[data-palette]')
    await page.wait_for_selector('dialog .pal')
    st = await page.evaluate("[...document.querySelectorAll('dialog .pq')].map(b => b.className.split(' ')[1])")
    check(st == ['a', 'a', 'm', 'am', 'v'], f'palette states correct {st}')
    await page.click('dialog button[value="close"]')
    # clear response
    await page.click(f'[data-opt="{keys[4]}"]')
    await page.click('[data-clear]')
    prog = await progress(page)
    check('4' not in prog['active']['ans'], 'runner: Clear response removes the answer')
    await page.reload()
    await page.wait_for_selector('.runner [data-q] .qtext')
    prog = await progress(page)
    check(prog['active']['ans'].get('0') == keys[0] and prog['active']['marked'].get('3') == 1, 'resume: answers and marks survive a reload')
    check((await page.locator('.run-qh h2').inner_text()).startswith('Question 5'), 'resume: returns to the current question')
    await page.click('[data-submit]')
    await page.wait_for_selector('dialog .kv')
    await page.click('dialog button[value="ok"]')
    await page.wait_for_selector('.score-card')
    score = await page.locator('.score-big').inner_text()
    check(score.replace(' ', '').startswith('7/20'), f'result: +4 +4 -1 = 7 / 20 (got {score!r})')
    rq = await page.locator('.pal-grid.review .pq').evaluate_all('els => els.map(e => e.className.split(" ")[1])')
    check(rq == ['r-c', 'r-w', 'r-u', 'r-c', 'r-u'], f'result: per-question verdicts {rq}')
    await page.click('[data-rf="w"]')
    vis = await page.locator('.pal-grid.review .pq:visible').count()
    check(vis == 1, 'result: Incorrect filter shows 1 question')
    await page.click('[data-rf="all"]')
    await page.click('.pal-grid.review .pq >> nth=1')
    await page.wait_for_selector('.qcard .fb.bad')
    check(await page.locator('.sol').count() == 1, 'solutions: incorrect question shows key and solution')

    # NEET full mock 1 via the series listing and instructions
    await page.goto(BASE + '#/tests?exam=neet')
    await page.wait_for_selector('.tcard')
    check(await page.locator('[data-tab-t]').count() == 4, 'tests: full mocks, subject, chapter and previous-year tabs')
    n_mocks = await page.locator('[data-tab-t="mocks"] small').inner_text()
    check(int(n_mocks) >= 10, f'tests: NEET has {n_mocks} full mocks')
    await page.click('[data-tab-t="years"]')
    await page.wait_for_selector('.yrow')
    check(await page.locator('.yrow').count() >= 5, 'tests: previous-year sets listed')
    await page.click('[data-tab-t="chapters"]')
    await page.wait_for_selector('[data-chs]')
    check(await page.locator('.tcard').count() >= 10, 'tests: chapter tests listed')
    await page.click('[data-tab-t="mocks"]')
    await page.wait_for_selector('[data-test="mock:neet:1"]')
    check(await fits(page, 390), 'tests listing: no horizontal overflow')
    await shot(page, 'v2-06a-tests-mobile.png', full=False)
    await page.click('[data-test="mock:neet:1"]')
    await page.wait_for_selector('[data-agree]')
    await page.click('[data-begin]')
    await page.wait_for_timeout(400)
    check('#/instructions' in page.url and await page.locator('.check.need').count() == 1, 'instructions: Start without agreeing flags the checkbox and stays')
    txt = await page.locator('.instr').inner_text()
    check('180' in txt and '200 min' in txt and '720' in txt, 'instructions: 180 questions, 200 min, 720 marks')
    await shot(page, 'v2-06b-instructions-mobile.png', full=False)
    await page.check('[data-agree]')
    await page.click('[data-begin]')
    await page.wait_for_selector('.runner [data-q] .qtext', timeout=60000)
    prog = await progress(page)
    act = prog['active']
    check(len(act['qs']) == 180 and act['cfg']['series'] == 'mock:neet:1', 'runner: NEET Full Mock 1 started with 180 questions')
    subj = [r['s'] for r in act['qs']]
    check(subj.count('physics') == 45 and subj.count('chemistry') == 45 and subj.count('biology') == 90, 'runner: 45 / 45 / 90 by section')
    await page.click('[data-sid="chemistry"]')
    await page.wait_for_timeout(200)
    check((await page.locator('.run-qh h2').inner_text()).startswith('Question 46'), 'runner: Chemistry tab jumps to Q46')
    check('on' in await page.get_attribute('[data-sid="chemistry"]', 'class'), 'runner: Chemistry tab highlighted')
    await page.click(f'[data-opt="{act["qs"][45]["k"]}"]')
    await page.wait_for_timeout(150)
    check((await page.locator('[data-sc="chemistry"]').inner_text()) == '1/45', 'runner: section tab shows answered count')
    await page.click('[data-next]')
    await page.click('[data-mark]')
    await page.wait_for_timeout(200)
    await shot(page, 'v2-07-runner-mobile.png', full=False)
    await page.click('[data-sid="biology"]')
    await page.click(f'[data-opt="{[L for L in "ABCD" if L != act["qs"][90]["k"]][0]}"]')
    await page.click('[data-palette]')
    await page.wait_for_selector('dialog .pal')
    await shot(page, 'v2-07b-palette-mobile.png', full=False)
    await page.click('dialog button[value="close"]')
    await page.click('[data-submit]')
    await page.click('dialog button[value="ok"]')
    await page.wait_for_selector('.score-card', timeout=20000)
    score = await page.locator('.score-big').inner_text()
    check(score.replace(' ', '').startswith('3/720'), f'mock result: +4 -1 = 3 / 720 (got {score!r})')
    check(await page.locator('.rank-band .rb').count() == 4, 'result: score summary band')
    rb = await page.locator('.rank-band').inner_text()
    check('percentile vs your 1 other NEET test' in rb, 'result: percentile compared with own history only')
    check(await page.locator('.result .tbl tbody tr').count() == 3, 'result: section-wise table has 3 sections')
    check(await page.locator('.donut').count() >= 2 and await page.locator('.chart .vb').count() == 180, 'result: donut and time-per-question charts drawn')
    check(await page.locator('.hbars li').count() == 3, 'result: section score bars')
    check(await fits(page, 390), 'result: no horizontal overflow')
    await shot(page, 'v2-08-result-mobile.png', full=False)
    await shot(page, 'v2-08b-result-full-mobile.png')
    await page.goto(BASE + '#/tests?exam=neet')
    await page.wait_for_selector('[data-test="mock:neet:1"]')
    check((await page.locator('[data-test="mock:neet:1"]').inner_text()) == 'Reattempt', 'tests: attempted mock offers Reattempt with score')
    await ctx.close()


# ===================================================================================== m4
async def m4(p):
    ctx, page = await open_ctx(p, 'mobile', MOB)
    await page.goto(BASE + '#/instructions?id=' + 'mock%3Ajee-main%3A1')
    await page.wait_for_selector('[data-agree]')
    await page.check('[data-agree]')
    await page.click('[data-begin]')
    await page.wait_for_selector('.runner [data-q] .qtext', timeout=60000)
    prog = await progress(page)
    act = prog['active']
    types = [r['t'] for r in act['qs']]
    check(len(act['qs']) == 75 and types.count('int') == 15, f'JEE Main mock: 75 questions incl. 15 numerical ({types.count("int")})')
    check((await math_ok(page, '.run-q'))['bad'] == 0, 'JEE Main mock: math renders in runner')
    first_int = types.index('int')
    await page.click(f'[data-opt="{act["qs"][0]["k"]}"]')
    await page.click('[data-palette]')
    await page.click(f'dialog [data-go="{first_int}"]')
    await page.wait_for_selector('[data-int]')
    await page.fill('[data-int]', '123456')
    await page.wait_for_timeout(200)
    await page.click('[data-submit]')
    await page.click('dialog button[value="ok"]')
    await page.wait_for_selector('.score-card')
    score = await page.locator('.score-big').inner_text()
    check(score.replace(' ', '').startswith('4/300'), f'JEE Main: +4 for MCQ, 0 for wrong numerical (got {score!r})')

    # auto-submit on load
    await page.goto(BASE + '#/custom-test?exam=neet&preset=chapter-quiz')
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
    await page.wait_for_selector('dialog .dlg-title')
    check('Leave this test' in await page.locator('dialog .dlg-title').inner_text() and '#/test' in page.url, 'runner: leaving a running test asks first and keeps the URL')
    await page.click('dialog button[value="ok"]')
    await page.wait_for_selector('.home')
    check(await page.locator('text=Resume test').count() == 1, 'home: Resume test card while a test is running')
    prog = await progress(page)
    prog['active']['endsAt'] = 1000
    await set_progress(page, prog)
    await page.reload()
    await page.wait_for_selector('.home')
    await page.goto(BASE + '#/test')
    await page.wait_for_selector('.score-card', timeout=15000)
    txt = await page.locator('.score-main').inner_text()
    sc = (await page.locator('.score-big').inner_text()).replace(' ', '')
    check('auto-submitted' in txt and sc.startswith('4/12'), f'auto-submit on load when time already ran out ({sc})')
    await ctx.close()

    # auto-submit by timer (fake clock; own context)
    b2 = await p.chromium.launch()
    cctx = await b2.new_context(**MOB)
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
    low = 'low' in await page2.get_attribute('.timer', 'class')
    await page2.clock.fast_forward('00:35')
    await page2.wait_for_selector('.score-card', timeout=10000)
    check('auto-submitted' in await page2.locator('.score-main').inner_text() and low, f'auto-submit at 0:00; timer turns red in the last 5 min ({t30})')
    await cctx.close()
    await b2.close()


# ===================================================================================== m5
async def m5(p):
    ctx, page = await open_ctx(p, 'mobile', MOB)
    await page.goto(BASE + '#/dash?exam=all')
    await page.wait_for_selector('.tiles')
    await settle(page)
    tiles = await page.locator('.tile-v').all_inner_texts()
    check(int(tiles[0].replace(',', '')) >= 8 and tiles[3].strip() == '4', f'dashboard: solved and tests counts {tiles}')
    check(await page.locator('.dash .donut').count() == 1, 'dashboard: attempted donut')
    check(await page.locator('.chart .ln.s1').count() == 1, 'dashboard: score trend line')
    check(await page.locator('.chart.heat rect.hm').count() >= 120 and await page.locator('.chart.heat rect.l1, .chart.heat rect.l2, .chart.heat rect.l3, .chart.heat rect.l4').count() >= 1, 'dashboard: questions-per-day heatmap with today filled')
    check(await page.locator('.dash .hbars li').count() >= 3, 'dashboard: accuracy by subject bars')
    check(await page.locator('.dash .chart .vb').count() == 6, 'dashboard: time-per-question distribution')
    check(await page.locator('.smatrix .sm-col').count() == 3 or 'at least 5 auto-checked' in await page.locator('.dash').inner_text(), 'dashboard: chapter strength matrix')
    check(await fits(page, 390), 'dashboard: no horizontal overflow')
    await shot(page, 'v2-09-dashboard-mobile.png', full=False)
    await shot(page, 'v2-09b-dashboard-full-mobile.png')
    async with page.expect_download() as dl:
        await page.click('[data-export]')
    d = await dl.value
    check(json.load(open(await d.path()))['app'] == 'nucleus-pyq', 'dashboard: export progress downloads JSON')

    await page.goto(BASE + '#/')
    await page.wait_for_selector('.home')
    check(await page.locator('text=Continue practice').count() == 1, 'home: continue card')
    check((await page.locator('.streak b').inner_text()).startswith('1 day'), 'home: streak 1 day')
    ring_txt = await page.locator('.goal-card .rg-big').text_content()
    check(int(ring_txt) >= 8, f'home: daily goal ring counts today ({ring_txt})')
    await page.click('text=Continue practice')
    await wait_q(page)
    check(True, 'home: continue opens the last question')
    await page.goto(BASE + '#/')
    await page.wait_for_selector('.rec .tcard')
    await shot(page, 'v2-03-home-mobile.png', full=False)
    await shot(page, 'v2-03b-home-full-mobile.png')

    # profile edit
    await page.goto(BASE + '#/profile')
    await page.wait_for_selector('.prof-card')
    await page.click('[data-edit]')
    await page.fill('[data-pform] [name="name"]', 'Riya Kumari Verma')
    await page.click('[data-pform] [data-cls="Dropper"]')
    await page.click('[data-pform] [data-ex="jee-main"]')
    await page.fill('[data-pform] [name="roll"]', 'NC-2041')
    await page.click('[data-save]')
    await page.wait_for_selector('[data-edit]')
    prog = await progress(page)
    check(prog['profile']['name'] == 'Riya Kumari Verma' and prog['profile']['cls'] == 'Dropper' and prog['profile']['roll'] == 'NC-2041' and prog['prefs']['exam'] == 'jee-main', 'profile: edits saved')
    check(await page.locator('.prof-card .avatar').inner_text() == 'RV', 'profile: avatar initials update')
    check(await page.locator('.rep-list li').count() == 1, 'profile: reported question listed')
    await page.click('[data-goal="30"]')
    prog = await progress(page)
    check(prog['prefs']['goal'] == 30, 'profile: daily goal saved')
    await shot(page, 'v2-10-profile-mobile.png')
    await page.click('[data-theme="dark"]')
    check(await page.evaluate('document.documentElement.dataset.theme') == 'dark', 'dark mode applies')
    await page.goto(BASE + '#/')
    await page.wait_for_selector('.rec .tcard')
    await shot(page, 'v2-11-home-dark-mobile.png', full=False)
    jq = chapter_qs('jee-main', 'mathematics', 'matrices-and-determinants')
    idx = next(i for i, q in enumerate(jq) if q['t'] == 'int' and ok_key(q))
    await page.goto(BASE + f'#/pyq/jee-main/mathematics/matrices-and-determinants/{idx}')
    await wait_q(page)
    await shot(page, 'v2-11b-question-dark-mobile.png', full=False)
    # contrast spot-check in dark mode: body text vs background
    cr = await page.evaluate('''() => { const L = (c) => { const m = c.match(/\\d+(\\.\\d+)?/g).map(Number).slice(0,3).map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126*m[0] + 0.7152*m[1] + 0.0722*m[2]; };
      const pairs = [['.top h1', '.page'], ['.qmeta .qsrc', '.qcard'], ['.opt-body', '.opt']].map(([a, b]) => { const x = document.querySelector(a), y = document.querySelector(b); if (!x || !y) return 99; let bg = getComputedStyle(y).backgroundColor; if (bg === 'rgba(0, 0, 0, 0)') bg = getComputedStyle(document.body).backgroundColor; const l1 = L(getComputedStyle(x).color), l2 = L(bg); return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05); }); return pairs; }''')
    check(all(c >= 4.5 for c in cr), f'dark mode: text contrast meets AA {[round(c, 1) for c in cr]}')

    # export / reset / import
    await page.goto(BASE + '#/profile')
    async with page.expect_download() as dl:
        await page.click('[data-export]')
    d = await dl.value
    path = await d.path()
    exported = json.load(open(path))
    check(exported['app'] == 'nucleus-pyq' and len(exported['data']['tests']) == 4 and exported['data']['profile']['name'] == 'Riya Kumari Verma', 'profile: export includes tests and profile')
    async with page.expect_download() as dl:
        await page.click('[data-export-csv]')
    csv = open(await (await dl.value).path(), encoding='utf-8-sig').read()
    check(csv.startswith('Exam,Subject,Chapter') and 'Current Electricity' in csv, 'profile: chapter report CSV')
    await page.click('[data-reset]')
    await page.click('dialog button[value="ok"]')
    await page.wait_for_timeout(300)
    prog = await progress(page)
    check(len(prog['attempts']) == 0 and len(prog['tests']) == 0 and prog['prefs']['theme'] == 'dark' and prog['profile']['name'] == 'Riya Kumari Verma', 'reset clears progress, keeps theme and profile')
    await page.set_input_files('[data-import]', path)
    await page.click('dialog button[value="ok"]')
    await page.wait_for_timeout(500)
    prog = await progress(page)
    check(len(prog['tests']) == 4 and len(prog['attempts']) >= 8, 'import restores progress')
    await page.click('[data-theme="system"]')

    # offline
    await page.goto(BASE + '#/pyq/neet/physics/current-electricity/1')
    await wait_q(page)
    PHASE[0] = 'offline'
    await ctx.set_offline(True)
    await page.reload()
    await wait_q(page)
    check(True, 'offline: app shell and a visited chapter load with no network')
    await page.goto(BASE + f'#/pyq/jee-main/mathematics/matrices-and-determinants/{idx}')
    await wait_q(page)
    m = await math_ok(page)
    check(m['bad'] == 0 and m['uses'] > 0, 'offline: visited JEE chapter renders math')
    await page.goto(BASE + '#/')
    await page.wait_for_selector('.home')
    check(True, 'offline: home renders')
    await page.goto(BASE + '#/pyq/jee-main/physics/atoms-and-nuclei')
    await page.wait_for_timeout(1500)
    check('offline' in (await page.locator('#view').inner_text()).lower(), 'offline: unvisited chapter shows a clear offline message')
    await shot(page, 'v2-m-offline-mobile.png', full=False)
    await ctx.set_offline(False)
    PHASE[0] = 'online'
    await ctx.close()


# ===================================================================================== d1
async def d1(p):
    ctx, page = await open_ctx(p, 'desktop', DESK, fresh=True)
    await page.goto(BASE)
    await page.wait_for_selector('.landing')
    check(await fits(page, 1280), 'desktop landing: no overflow')
    check(await page.locator('.ln-links').is_visible(), 'desktop landing: section links visible')
    await shot(page, 'v2-21-landing-desktop.png', full=False)
    await shot(page, 'v2-21b-landing-full-desktop.png')
    await page.click('.exam-card[data-pick="jee-main"]')
    await page.wait_for_selector('.onb [name="name"]')
    await page.fill('[name="name"]', 'Aarav Gupta')
    await page.click('[data-cls="Class 11"]')
    await page.click('[data-nextstep]')
    await page.wait_for_selector('[data-ex="jee-main"].on')
    check(True, 'desktop onboarding: exam picked on the landing page is preselected')
    await page.click('[data-nextstep]')
    await page.wait_for_selector('[data-skip]')
    await page.click('[data-skip]')
    await page.wait_for_selector('.home')
    await page.wait_for_selector('.rec .tcard')
    check(await page.locator('.side').is_visible() and not await page.locator('.tabbar').is_visible(), 'desktop: sidebar instead of bottom nav')
    check('Aarav Gupta' in await page.locator('[data-userchip]').inner_text(), 'desktop: sidebar shows the student')
    await shot(page, 'v2-22-home-desktop.png', full=False)
    await page.goto(BASE + '#/pyq/jee-main?s=physics')
    await page.wait_for_selector('.chlist .ch')
    await shot(page, 'v2-23-chapters-desktop.png', full=False)
    await page.goto(BASE + '#/pyq/jee-main/physics/current-electricity/3')
    await wait_q(page)
    check((await math_ok(page))['bad'] == 0, 'desktop: JEE physics question renders')
    await page.wait_for_timeout(2500)
    imgs = await page.evaluate("[...document.querySelectorAll('[data-q] img')].map(i => i.naturalWidth)")
    check(len(imgs) >= 1 and all(w > 0 for w in imgs) and await page.locator('.img-fail').count() == 0, f'desktop: remote question figure loads {imgs}')
    jq = chapter_qs('jee-main', 'physics', 'current-electricity')
    await page.keyboard.press(['A', 'B', 'C', 'D'][(['A', 'B', 'C', 'D'].index(jq[3]['k']) if jq[3].get('k') in list('ABCD') else 0)])
    await page.keyboard.press('s')
    await page.wait_for_selector('.sol')
    check(True, 'desktop: keyboard answer and S opens the solution')
    await shot(page, 'v2-24-question-desktop.png', full=False)
    await page.goto(BASE + '#/tests')
    await page.wait_for_selector('.tcard')
    check((await page.locator('.pill.on').first.inner_text()) == 'JEE Main', 'desktop tests: target exam selected')
    await shot(page, 'v2-25-tests-desktop.png', full=False)
    await page.click('[data-test="mock:jee-main:1"]')
    await page.wait_for_selector('[data-agree]')
    await shot(page, 'v2-26-instructions-desktop.png', full=False)
    await ctx.close()


# ===================================================================================== d2
async def d2(p):
    ctx, page = await open_ctx(p, 'desktop', DESK)
    await page.goto(BASE + '#/instructions?id=mock%3Ajee-main%3A1')
    await page.wait_for_selector('[data-agree]')
    await page.check('[data-agree]')
    await page.click('[data-begin]')
    await page.wait_for_selector('.runner [data-q] .qtext', timeout=60000)
    await page.wait_for_selector('[data-pal-d] .pq')
    check(await page.locator('.rp-user').inner_text() != '', 'desktop runner: palette shows the student')
    prog = await progress(page)
    for i in range(6):
        await page.click(f'[data-opt="{prog["active"]["qs"][i]["k"]}"]')
        await page.click('[data-next]')
    await page.click('[data-mark]')
    await page.click('[data-sid="chemistry"]')
    await page.wait_for_timeout(300)
    check(await fits(page, 1280), 'desktop runner: no overflow')
    await shot(page, 'v2-27-runner-desktop.png', full=False)
    await page.click('[data-submit]')
    await page.click('dialog button[value="ok"]')
    await page.wait_for_selector('.score-card')
    check((await page.locator('.score-big').inner_text()).replace(' ', '').startswith('24/300'), 'desktop: 6 correct = 24 / 300')
    await shot(page, 'v2-28-result-desktop.png')
    # practise a little so the dashboard has data
    nq = chapter_qs('neet', 'physics', 'current-electricity')
    j0 = next(i for i in range(len(nq) - 6) if all(ok_key(nq[i + d]) for d in range(6)))
    await page.goto(BASE + f'#/pyq/neet/physics/current-electricity/{j0}')
    await wait_q(page)
    for i in range(j0, j0 + 6):
        k = nq[i]['k'] if i % 3 else [L for L in 'ABCD' if L != nq[i]['k']][0]
        await page.click(f'[data-opt="{k}"]')
        await page.wait_for_selector('.fb')
        await page.click('[data-next]')
        await page.wait_for_timeout(150)
    await page.goto(BASE + '#/dash?exam=all')
    await page.wait_for_selector('.smatrix')
    check(await page.locator('.smatrix .sm-chip').count() >= 1, 'desktop dashboard: chapter strength matrix rates a chapter')
    check(await fits(page, 1280), 'desktop dashboard: no overflow')
    await shot(page, 'v2-29-dashboard-desktop.png')
    await page.goto(BASE + '#/profile')
    await page.wait_for_selector('.prof-card')
    await shot(page, 'v2-30-profile-desktop.png', full=False)
    await page.click('[data-theme-toggle]')
    check(await page.evaluate('document.documentElement.dataset.theme') == 'dark', 'desktop: sidebar dark mode toggle')
    await page.goto(BASE + '#/dash?exam=all')
    await page.wait_for_selector('.smatrix')
    await shot(page, 'v2-31-dashboard-dark-desktop.png', full=False)
    await page.goto(BASE + '#/')
    await page.wait_for_selector('.rec .tcard')
    await shot(page, 'v2-32-home-dark-desktop.png', full=False)
    await page.click('[data-theme-toggle]')
    await ctx.close()


# ===================================================================================== v3
FIX = os.path.join(WORK, 'tests', 'fixtures', 'progress-returning.json')


async def seed(page, data):
    await page.goto(BASE + '#/welcome')
    await page.wait_for_selector('.landing')
    await page.evaluate("""(d) => new Promise((res) => {
      const r = indexedDB.open('nucleus-pyq', 1);
      r.onupgradeneeded = () => r.result.createObjectStore('kv');
      r.onsuccess = () => { const tx = r.result.transaction('kv', 'readwrite'); if (d) tx.objectStore('kv').put(d, 'progress'); else tx.objectStore('kv').delete('progress'); tx.oncomplete = () => res(true); };
    })""", data)


async def v3(p):
    """Navigation, back behaviour, not-found, shortcuts, guards, undo, migration, theme mid-test, drills."""
    ctx, page = await open_ctx(p, 'v3', MOB, fresh=True)
    fx = json.load(open(FIX))
    fx['prefs']['exam'] = 'neet'
    fx['active'] = None

    # --- returning user whose progress only exists in the old v2 localStorage format
    old = json.loads(json.dumps(fx))
    old['v'] = 2
    old['prefs'].pop('haptics', None)
    await page.goto(BASE + '#/welcome')
    await page.wait_for_selector('.landing')
    await page.evaluate("(d) => localStorage.setItem('nucleus-pyq-progress', JSON.stringify(d))", old)
    await page.reload()
    await page.wait_for_selector('.landing')
    await page.goto(BASE + '#/')
    await page.wait_for_selector('.home .hello h1')
    check('Riya' in await page.locator('.hello h1').inner_text(), 'migration: v2 localStorage progress opens on home')
    await page.goto(BASE + '#/profile')
    await page.wait_for_selector('[data-haptics]')
    prog = await progress(page)
    check(prog and prog['v'] == 3 and prog['prefs'].get('haptics') is True and len(prog['tests']) == 4, 'migration: schema 3 saved with haptics default and all 4 tests kept')

    # --- bottom tab bar: 5 tabs with one active
    tabs = await page.locator('.tabbar a').all_inner_texts()
    check([t.strip() for t in tabs] == ['Home', 'PYQs', 'Tests', 'Analytics', 'Profile'], f'tab bar: Home, PYQs, Tests, Analytics, Profile ({tabs})')
    check((await page.locator('.tabbar a.on').inner_text()).strip() == 'Profile' and await page.locator('.tabbar a[aria-current="page"]').count() == 1, 'tab bar: active tab marked with aria-current')

    # --- browser back returns to the previous screen, list scroll is restored
    await page.goto(BASE + '#/pyq/neet?s=physics')
    await page.wait_for_selector('.chlist .ch')
    await page.click('.chlist a[href*="current-electricity"]')
    await page.wait_for_selector('.qlist .qi')
    await page.evaluate('scrollTo(0, 900)')
    await page.wait_for_timeout(150)
    y0 = await page.evaluate('scrollY')
    await page.evaluate("document.querySelectorAll('.qlist .qi')[8].click()")
    await wait_q(page)
    check('/current-electricity/' in page.url and await page.locator('.crumbs a').count() == 2, 'question: breadcrumb shows exam and subject')
    await page.go_back()
    await page.wait_for_selector('.qlist .qi')
    await page.wait_for_timeout(300)
    y1 = await page.evaluate('scrollY')
    check(abs(y1 - y0) < 40, f'back: question list scroll position restored ({y0} -> {y1})')
    await page.go_back()
    await page.wait_for_selector('.chlist .ch')
    check('#/pyq/neet' in page.url, 'back: second Back returns to the chapter list')

    # in-app back button uses history when the previous screen is the parent
    await page.click('.chlist a[href*="current-electricity"]')
    await page.wait_for_selector('.qlist .qi')
    await page.click('.top [data-back]')
    await page.wait_for_selector('.chlist .ch')
    n_before = await page.evaluate('history.length')
    await page.click('.chlist a[href*="current-electricity"]')
    await page.wait_for_selector('.qlist .qi')
    await page.click('.top [data-back]')
    await page.wait_for_selector('.chlist .ch')
    check(await page.evaluate('history.length') == n_before, 'back button: steps back through history instead of stacking entries')

    # --- deep links and not-found
    await page.goto(BASE + '#/pyq/neet/physics/current-electricity/3')
    await wait_q(page)
    check((await page.locator('[data-pos]').inner_text()).startswith('Question 4'), 'deep link: question opens directly')
    nav = await page.evaluate("(() => { const r = document.querySelector('.qnav').getBoundingClientRect(); return [r.top, r.bottom, document.querySelector('.tabbar').getBoundingClientRect().top]; })()")
    check(0 < nav[0] and nav[1] <= nav[2], f'question: sticky Previous/Next bar stays on screen above the tab bar {nav}')
    for bad, title in [('#/nope/at/all', 'Page not found'), ('#/pyq/neet/physics/no-such-chapter', 'Chapter not found'), ('#/pyq/xyz', 'Exam not found'),
                       ('#/result/zzz', 'Result not found'), ('#/review/zzz/0', 'Solution not found')]:
        await page.goto(BASE + bad)
        await page.wait_for_selector('.nf h1')
        ok = title in await page.locator('.nf h1').inner_text() and await page.locator('.nf a[href="#/"]').count() == 1
        check(ok, f'not found: {bad} shows "{title}" with a way home')
    await page.click('.nf a[href="#/"]')
    await page.wait_for_selector('.home')
    await page.goto(BASE + '#/test')
    await page.wait_for_selector('.empty h1')
    check('No test in progress' in await page.locator('.empty h1').inner_text(), 'deep link: #/test with no running test explains and links to tests')

    # --- practice: undoable bookmark removal
    await page.goto(BASE + '#/pyq/neet/physics/current-electricity/2')
    await wait_q(page)
    await page.click('[data-bm]')
    await page.wait_for_timeout(100)
    if await page.get_attribute('[data-bm]', 'aria-pressed') == 'false':
        await page.click('[data-bm]')
        await page.wait_for_timeout(100)
    await page.click('[data-bm]')
    await page.wait_for_selector('#toast.show .toast-act')
    check(await page.get_attribute('[data-bm]', 'aria-pressed') == 'false', 'bookmark: removed')
    await page.click('#toast .toast-act')
    await page.wait_for_timeout(200)
    check(await page.get_attribute('[data-bm]', 'aria-pressed') == 'true', 'toast: Undo restores the bookmark')

    # --- dashboard: weak chapters drill, tooltips
    await page.goto(BASE + '#/dash?exam=neet')
    await page.wait_for_selector('.today')
    await settle(page)
    check(await page.locator('.today .ringc').count() == 1 and 'streak' in await page.locator('.today-s').inner_text(), 'analytics: today ring and streak')
    await page.locator('.dash .chart.bars .hit').first.click()
    await page.wait_for_selector('#tip.show')
    check(':' in await page.locator('#tip').inner_text(), 'analytics: tapping a bar shows its value')
    check(await page.locator('.weak-card .wk-list li').count() >= 1, 'analytics: weakest chapters listed')
    await page.click('[data-drill]')
    await page.wait_for_selector('dialog .dlg-title')
    check('drill' in (await page.locator('dialog .dlg-title').inner_text()).lower(), 'Practise these: confirm shows the drill')
    await page.click('dialog button[value="ok"]')
    await page.wait_for_selector('.runner [data-q] .qtext', timeout=30000)
    prog = await progress(page)
    act = prog['active']
    weak_keys = set(act['cfg']['chapters'])
    check(act['cfg']['preset'] == 'weak' and all(f"{r['s']}/{r['c']}" in weak_keys for r in act['qs']) and all(r.get('k') for r in act['qs']), f'Practise these: drill uses only weak chapters and keyed questions ({len(act["qs"])} Qs)')
    check(not await page.locator('.tabbar').is_visible(), 'runner: tab bar hidden inside the test')

    # --- runner: keyboard, clear undo, back guard, theme change mid-test, double tap submit
    k0 = act['qs'][0]['k']
    await page.keyboard.press(str('ABCD'.index(k0) + 1))
    await page.wait_for_timeout(150)
    prog = await progress(page)
    check(prog['active']['ans'].get('0') == k0, f'runner keys: {"ABCD".index(k0) + 1} picks option {k0}')
    await page.click('[data-clear]')
    await page.wait_for_selector('#toast.show .toast-act')
    await page.click('#toast .toast-act')
    await page.wait_for_timeout(350)
    prog = await progress(page)
    check(prog['active']['ans'].get('0') == k0, 'runner: Undo after Clear response puts the answer back')
    await page.keyboard.press('m')
    await page.wait_for_timeout(150)
    prog = await progress(page)
    check(prog['active']['marked'].get('0') == 1 and prog['active']['cur'] == 1, 'runner keys: M marks for review and moves on')
    await page.keyboard.press('ArrowLeft')
    await page.wait_for_timeout(150)
    check((await page.locator('.run-qh h2').inner_text()).startswith('Question 1'), 'runner keys: left arrow goes back')
    await page.go_back()
    await page.wait_for_selector('dialog .dlg-title')
    check('Leave this test' in await page.locator('dialog .dlg-title').inner_text() and '#/test' in page.url, 'runner: hardware Back asks before leaving')
    await page.click('dialog button[value="cancel"]')
    await page.wait_for_timeout(200)
    check(await page.locator('.runner [data-q]').count() == 1 and '#/test' in page.url, 'runner: Stay keeps the test open')
    await page.emulate_media(color_scheme='dark')
    await page.wait_for_timeout(200)
    check(await page.evaluate('document.documentElement.dataset.theme') == 'dark' and await page.locator('.runner [data-q] .qtext').count() == 1, 'theme: system switch to dark mid-test re-themes without losing the test')
    await page.emulate_media(color_scheme='light')
    await page.dblclick('[data-submit]')
    await page.wait_for_timeout(300)
    check(await page.locator('dialog[open]').count() == 1, 'runner: double tap on Submit opens one dialog')
    await page.click('dialog button[value="ok"]')
    await page.wait_for_selector('.score-card')
    n_tests = len((await progress(page))['tests'])
    check(n_tests == 5, f'runner: one submission saved ({n_tests} tests)')
    await page.go_back()
    await page.wait_for_timeout(600)
    check('#/test' not in page.url and await page.locator('.runner').count() == 0, 'back from a result never re-opens the finished test')

    # --- instructions: double tap on Start creates one test
    await page.goto(BASE + '#/instructions?id=' + 'mock%3Aneet%3A2')
    await page.wait_for_selector('[data-agree]')
    await page.check('[data-agree]')
    await page.dblclick('[data-begin]')
    await page.wait_for_selector('.runner [data-q] .qtext', timeout=60000)
    await page.wait_for_timeout(300)
    check(await page.locator('dialog[open]').count() == 0, 'instructions: double tap on Start opens the test once (no replace prompt)')
    await page.click('[data-opt="A"]')
    await page.wait_for_timeout(300)
    await page.reload()
    await page.wait_for_selector('.runner [data-q] .qtext', timeout=60000)
    prog = await progress(page)
    check(prog['active']['ans'].get('0') == 'A', 'resume: answer survives a reload')
    await page.click('[data-exit]')
    await page.click('dialog button[value="ok"]')
    await page.wait_for_selector('.tests-page')
    check((await progress(page))['active'] is not None, 'exit: leaving keeps the test resumable')
    check(await page.locator('.cta.warn-edge').count() == 1, 'tests: resume card after leaving')

    # --- keyboard shortcut help on desktop width
    await page.set_viewport_size({'width': 1280, 'height': 800})
    await page.goto(BASE + '#/pyq/neet/physics/current-electricity/2')
    await wait_q(page)
    await page.keyboard.press('Shift+Slash')
    await page.wait_for_selector('dialog .kb')
    check(await page.locator('dialog kbd').count() >= 6, 'shortcuts: ? opens the keyboard shortcut list')
    await page.keyboard.press('Escape')
    await ctx.close()

    # --- reduced motion and a brand-new student
    b = await p.chromium.launch()
    c2 = await b.new_context(**MOB, reduced_motion='reduce')
    await c2.add_init_script("window.__cls = 0; new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__cls += e.value; }).observe({ type: 'layout-shift', buffered: true });")
    pg = await c2.new_page()
    watch(pg, 'reduced')
    await seed(pg, fx)
    await pg.goto(BASE + '#/dash?exam=all')
    await pg.wait_for_selector('.tiles')
    await pg.wait_for_timeout(50)
    check(await pg.locator('[data-cu]:not(.cu-done)').count() == 0, 'reduced motion: count-up numbers show final values at once')
    await pg.reload()
    await pg.wait_for_selector('.tiles')
    await pg.wait_for_timeout(800)
    cls = await pg.evaluate('window.__cls')
    check(cls < 0.1, f'layout shift on load stays under 0.1 (CLS {cls:.3f})')
    dur = await pg.evaluate("getComputedStyle(document.querySelector('.page')).animationDuration")
    check(dur.endswith('s') and float(dur.rstrip('ms').rstrip('s') or 0) * (0.001 if dur.endswith('ms') else 1) < 0.001, f'reduced motion: page transition off ({dur})')
    await seed(pg, {'v': 3, 'profile': {'name': 'New Student', 'cls': 'Class 11'}, 'prefs': {'exam': 'jee-main', 'theme': 'light', 'goal': 20}, 'attempts': {}, 'bookmarks': {}, 'tests': [], 'days': {}, 'reports': {}, 'active': None, 'last': None})
    await pg.goto(BASE + '#/')
    await pg.reload()
    await pg.wait_for_selector('.start-card')
    check(await pg.locator('.steps-l li.next .btn').count() == 1, 'new user: home shows Getting started with the next step')
    await pg.goto(BASE + '#/dash')
    await pg.wait_for_selector('.first-run')
    check(await pg.locator('.dash .chart').count() == 0 and await pg.locator('.first-run a[href="#/pyq"]').count() == 1, 'new user: analytics explains the first step instead of empty charts')
    await c2.close()
    await b.close()


PHASES = {'m1': m1, 'm2': m2, 'm3': m3, 'm4': m4, 'm5': m5, 'd1': d1, 'd2': d2, 'v3': v3}


async def main(names):
    os.makedirs(SHOT, exist_ok=True)
    ensure_server()
    t0 = time.time()
    async with async_playwright() as p:
        for n in names:
            PHASE[0] = 'online'
            print(f'--- phase {n}', flush=True)
            await PHASES[n](p)
    print('\nCHECKS', sum(1 for r in RESULTS if r[0] == 'PASS'), 'passed in', round(time.time() - t0), 's')
    noisy = [e for e in ERRORS if not (e[0].endswith('/offline') and ('Failed to load resource' in e[2] or 'ERR_INTERNET_DISCONNECTED' in e[2]))]
    print('CONSOLE ERRORS', len(noisy))
    for e in noisy:
        print('  ', e)
    print('expected offline noise:', len(ERRORS) - len(noisy), sorted({e[2][:70] for e in ERRORS if e not in noisy}))
    log = os.path.join(WORK, 'tests', 'e2e-last.json')
    prev = json.load(open(log)) if os.path.exists(log) and names != list(PHASES) else {}
    for n in names:
        prev[n] = {'passed': sum(1 for r in RESULTS if r[0] == 'PASS'), 'checks': [r[1] for r in RESULTS], 'console_errors': [list(e) for e in noisy]}
    json.dump(prev, open(log, 'w'), indent=1)
    if noisy:
        sys.exit(1)


if __name__ == '__main__':
    args = [a for a in sys.argv[1:] if a in PHASES] or list(PHASES)
    asyncio.run(main(args))

#!/usr/bin/env python3
"""Nucleus PYQ data build.

Reads the raw SQLite dumps in work/data/ and writes the app's static data to
<out>/data/:
  index.json                      exams > subjects > chapters (counts, years, key coverage)
  pool/<exam>.json                compact list of test-eligible questions (for the test builder)
  q/<exam>/<subject>/<chapter>.<n>.json   question chunks (lazy loaded)
  mjx.svg                         merged MathJax glyph sprite (shared by JEE + CBSE 12)
  img/...                         locally mirrored NEET figures
  stats.json                      coverage report

Rules: never invent an answer. A question is test-eligible only when an explicit
key exists in the source (key column, an explicit "Correct answer is" section, or
an explicit "correct option is (X)" sentence in the source's own solution).
"""
import hashlib, html, json, os, re, sqlite3, subprocess, sys, urllib.request, collections, time

from ftfy import fix_text

HERE = os.path.dirname(os.path.abspath(__file__))
APP = os.path.dirname(HERE)
WORK = os.path.dirname(APP)
DATA = os.path.join(WORK, 'data')
sys.path.insert(0, APP)
from keyx import extract as extract_key, match_final  # noqa: E402
sys.path.insert(0, HERE)
import audit  # noqa: E402

OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(WORK, 'dist')
OUTD = os.path.join(OUT, 'data')
CACHE = os.path.join(APP, '.cache')
os.makedirs(CACHE, exist_ok=True)

CHUNK_BYTES = 70_000   # target uncompressed bytes per chunk file
CHUNK_MAX_Q = 30

EXAMS = [
    ('neet', 'NEET', 'NEET UG'),
    ('jee-main', 'JEE Main', 'JEE Main'),
    ('jee-adv', 'JEE Advanced', 'JEE Advanced'),
    ('cbse12', 'CBSE 12', 'CBSE Class 12 Boards'),
    ('cbse10', 'CBSE 10', 'CBSE Class 10 Boards'),
]
SUBJ_NAMES = {'biology': 'Biology', 'chemistry': 'Chemistry', 'physics': 'Physics', 'mathematics': 'Mathematics',
              'maths': 'Mathematics', 'science': 'Science', 'social': 'Social Science'}
SUBJ_ORDER = ['physics', 'chemistry', 'biology', 'mathematics', 'science', 'social']

stats = collections.defaultdict(lambda: collections.Counter())


def slugify(s):
    s = re.sub(r'[^a-z0-9]+', '-', s.lower()).strip('-')
    return s[:60] or 'misc'


def sid(*parts):
    h = hashlib.sha1('|'.join(parts).encode()).digest()
    n = int.from_bytes(h[:6], 'big')
    out = ''
    alphabet = '0123456789abcdefghijklmnopqrstuvwxyz'
    while n:
        n, r = divmod(n, 36)
        out = alphabet[r] + out
    return out[:8]


# ---------------------------------------------------------------- HTML tools
TAG = re.compile(r'<!--.*?-->|<(/?)([a-zA-Z][\w:-]*)((?:[^>"\']|"[^"]*"|\'[^\']*\')*?)(/?)>', re.S)
ATTR = re.compile(r'([\w:-]+)(?:\s*=\s*("([^"]*)"|\'([^\']*)\'|([^\s>]+)))?')
VOID = {'br', 'img', 'hr', 'input', 'meta', 'link', 'source', 'wbr', 'col', 'area', 'base', 'embed', 'param', 'track'}
DROP_SUBTREE = {'script', 'style', 'button', 'noscript', 'iframe', 'nav', 'aside', 'footer', 'header', 'form',
                'select', 'textarea', 'ins', 'mjx-assistive-mml', 'math', 'h2', 'object', 'video', 'audio', 'template'}
UNWRAP = {'a', 'section', 'picture', 'font', 'center', 'article', 'main', 'label', 'colgroup', 'span', 'tbody', 'thead', 'tfoot'}
KEEP_HTML = {'p', 'div', 'br', 'sub', 'sup', 'b', 'strong', 'i', 'em', 'u', 'table', 'tr', 'td', 'th', 'ul', 'ol', 'li',
             'img', 'h3', 'h4', 'h5', 'h6', 'hr', 'pre', 'code', 'blockquote', 's', 'small', 'big'}
SVG_TAGS = {'svg', 'g', 'use', 'rect', 'path', 'text', 'line', 'polyline', 'polygon', 'circle', 'ellipse', 'defs', 'tspan'}

GLYPH_MAP = {}   # MJX id -> short id
missing_glyphs = collections.Counter()


def first_chunk(s, start=0):
    """Return s[start:end] where end is the first unmatched closing tag at depth 0."""
    depth = 0
    for m in TAG.finditer(s, start):
        if m.group(0).startswith('<!--'):
            continue
        close, name, _, selfc = m.group(1), m.group(2).lower(), m.group(3), m.group(4)
        if close:
            if depth == 0:
                return s[start:m.start()]
            depth -= 1
        elif selfc or name in VOID:
            continue
        else:
            depth += 1
    return s[start:]


def section_after(s, title):
    m = re.search(r'<h2[^>]*>\s*' + title + r'\s*</h2>\s*', s or '', re.I)
    if not m:
        return None
    return first_chunk(s, m.end())


def fix_txt(t):
    if re.search('[ÂâÃ]', t):
        t = fix_text(t)
        t = t.replace('Â', '')
    return t


def parse_attrs(a):
    out = []
    for m in ATTR.finditer(a or ''):
        k = m.group(1)
        v = m.group(3) if m.group(3) is not None else (m.group(4) if m.group(4) is not None else (m.group(5) or ''))
        out.append((k, v))
    return out


def q(v):
    return '"' + v.replace('"', '&quot;') + '"'


def sanitize(s, img_hook=None):
    """Whitelist-based rebuild of a MathJax-SVG HTML fragment."""
    if not s:
        return ''
    out = []
    stack = []  # (name, emitted_name or None)
    skip = 0
    pos = 0
    for m in TAG.finditer(s):
        text = s[pos:m.start()]
        pos = m.end()
        if not skip and text:
            out.append(fix_txt(text))
        tok = m.group(0)
        if tok.startswith('<!--'):
            continue
        close, name, attrs, selfc = m.group(1), m.group(2).lower(), m.group(3), m.group(4)
        if close:
            # pop to matching
            idx = None
            for i in range(len(stack) - 1, -1, -1):
                if stack[i][0] == name:
                    idx = i
                    break
            if idx is None:
                continue
            while len(stack) > idx:
                n, emitted, skipping = stack.pop()
                if skipping:
                    skip -= 1
                elif emitted and not skip:
                    out.append('</%s>' % emitted)
            continue
        is_void = bool(selfc) or name in VOID
        if skip:
            if not is_void:
                stack.append((name, None, False))
            continue
        if name in DROP_SUBTREE:
            if not is_void:
                stack.append((name, None, True))
                skip += 1
            continue
        A = parse_attrs(attrs)
        emitted = None
        piece = None
        if name == 'mjx-container':
            disp = any(k == 'display' and v == 'true' for k, v in A)
            emitted = 'span'
            piece = '<span class="%s">' % ('m md' if disp else 'm')
        elif name in SVG_TAGS:
            keep = []
            for k, v in A:
                kl = k.lower()
                if kl.startswith('data-') or kl in ('class', 'id', 'jax', 'm', 'aria-hidden', 'focusable', 'role', 'xmlns', 'xmlns:xlink'):
                    continue
                if name == 'g' and ((kl in ('stroke', 'fill') and v == 'currentColor') or (kl == 'stroke-width' and v == '0')):
                    continue
                if name == 'svg' and kl == 'style':
                    mm = re.search(r'vertical-align:\s*([-\d.]+ex)', v)
                    if mm and mm.group(1) not in ('0ex', '0'):
                        keep.append(('style', 'vertical-align:' + mm.group(1)))
                    continue
                if kl in ('href', 'xlink:href'):
                    gid = v.lstrip('#')
                    if gid not in GLYPH_MAP:
                        missing_glyphs[gid] += 1
                        continue
                    keep.append(('href', '#' + GLYPH_MAP[gid]))
                    continue
                keep.append((kl if kl != 'viewbox' else 'viewBox', v))
            if name == 'g' and not keep and not is_void:
                stack.append((name, None, False))  # unwrap attribute-less group
                continue
            piece = '<' + name + ''.join(' %s=%s' % (k, q(v)) for k, v in keep) + ('/>' if is_void else '>')
            emitted = name
        elif name == 'img':
            src = dict((k.lower(), v) for k, v in A).get('src', '')
            if not src or src.startswith('data:') and len(src) > 200000:
                continue
            if img_hook:
                src = img_hook(src)
            piece = '<img src=%s alt="Figure" loading="lazy" decoding="async" referrerpolicy="no-referrer">' % q(html.unescape(src).replace('&', '&amp;'))
            stats['images']['count'] += 1
        elif name in KEEP_HTML:
            keep = []
            for k, v in A:
                kl = k.lower()
                if kl in ('colspan', 'rowspan') and v.isdigit():
                    keep.append((kl, v))
                if name == 'ol' and kl in ('start', 'type'):
                    keep.append((kl, v))
            piece = '<' + name + ''.join(' %s=%s' % (k, q(v)) for k, v in keep) + '>'
            emitted = None if name in VOID else name
            if name in ('h3', 'h4', 'h5', 'h6'):
                piece = '<p><b>'
                emitted = 'b></p'
        elif name in UNWRAP or name.startswith('mjx-') or True:
            # unknown/unwrap: keep children, drop tag
            if not is_void:
                stack.append((name, None, False))
            continue
        if piece:
            out.append(piece)
        if not is_void:
            stack.append((name, emitted, False))
    tail = s[pos:]
    if not skip and tail:
        out.append(fix_txt(tail))
    while stack:
        n, emitted, skipping = stack.pop()
        if emitted and not skipping:
            out.append('</%s>' % emitted)
    r = ''.join(out)
    # tidy
    r = re.sub(r'(<br>\s*){3,}', '<br><br>', r)
    r = re.sub(r'<(p|div)>\s*</\1>', '', r)
    r = re.sub(r'[ \t\r\n]+', ' ', r)
    r = re.sub(r'^\s*(<br>\s*)+|(\s*<br>)+\s*$', '', r)
    r = compact_svg(r)
    return r.strip()


USE_IN_G = re.compile(r'<g transform="translate\(([-\d.]+),([-\d.]+)\)"><use href="(#\w+)"/></g>')


def compact_svg(r):
    def rep(m):
        x, y, h = m.group(1), m.group(2), m.group(3)
        return '<use href="%s"%s%s/>' % (h, '' if x == '0' else ' x="%s"' % x, '' if y == '0' else ' y="%s"' % y)
    r = USE_IN_G.sub(rep, r)
    r = re.sub(r'translate\(([-\d.]+),0\)', r'translate(\1)', r)
    r = r.replace('></rect>', '/>').replace('></use>', '/>')
    return r


def stack_has_svg(stack):
    return any(n == 'svg' for n, _, _ in stack)


def plain(h):
    t = re.sub(r'<svg.*?</svg>', ' ', h or '', flags=re.S)
    t = re.sub(r'<[^>]+>', ' ', t)
    t = html.unescape(t)
    return re.sub(r'\s+', ' ', t).strip()


def text_to_html(t):
    t = fix_txt(t or '').strip()
    t = html.escape(t, quote=False)
    t = re.sub(r'\r\n?', '\n', t)
    t = re.sub(r'\n{3,}', '\n\n', t)
    return t.replace('\n', '<br>')


# ---------------------------------------------------------------- KaTeX
def match_brace(t, i):
    """t[i] == '{'; return index of the matching '}' or None."""
    depth = 0
    for j in range(i, len(t)):
        ch = t[j]
        if ch == '\\':
            continue
        if ch == '{' and (j == 0 or t[j - 1] != '\\'):
            depth += 1
        elif ch == '}' and (j == 0 or t[j - 1] != '\\'):
            depth -= 1
            if depth == 0:
                return j
    return None


FMT = {'textbf': 'b', 'textit': 'i', 'emph': 'i', 'text': None, 'mathrm': None}


def text_segments(t):
    """Segments of a non-math text run: ('t', str) | ('m', tex, display) | ('open'|'close', tag).
    Handles LaTeX that the source left outside $...$: \\ce{..} chemistry, \\textbf/\\textit/\\emph, \\\\ and literal \\n."""
    out, buf, i = [], [], 0
    def flush():
        if buf:
            out.append(('t', ''.join(buf)))
            buf.clear()
    while i < len(t):
        if t.startswith('\\ce{', i):
            j = match_brace(t, i + 3)
            if j:
                flush()
                out.append(('m', t[i:j + 1], False))
                i = j + 1
                continue
        m = re.match(r'\\(textbf|textit|emph|text|mathrm)\{', t[i:])
        if m:
            j = match_brace(t, i + len(m.group(0)) - 1)
            if j:
                flush()
                tag = FMT[m.group(1)]
                if tag:
                    out.append(('open', tag))
                out.extend(text_segments(t[i + len(m.group(0)):j]))
                if tag:
                    out.append(('close', tag))
                i = j + 1
                continue
        if t.startswith('\\\\', i):
            buf.append('\n')
            i += 2
            continue
        if t.startswith('\\n', i) and i + 2 < len(t) and t[i + 2].isalpha() and not t.startswith('\\nu', i):
            buf.append('\n')
            i += 2
            continue
        buf.append(t[i])
        i += 1
    flush()
    return out


def render_tex_batch(texts):
    """texts: list of plain strings with $..$ math (and stray LaTeX). Returns list of html."""
    pieces = []
    jobs = []
    for t in texts:
        segs = []
        t = fix_txt(t or '').strip()
        t = re.sub(r'\r\n?', '\n', t)
        parts = re.split(r'(\$\$.+?\$\$|(?<!\\)\$(?!\s).+?(?<![\s\\])\$)', t, flags=re.S)
        for p in parts:
            if not p:
                continue
            if p.startswith('$$') and p.endswith('$$') and len(p) > 4:
                segs.append(('m', len(jobs), p))
                jobs.append({'tex': p[2:-2], 'display': True})
            elif re.fullmatch(r'\$\d[\d.,]*\$', p):
                segs.append(('t', p[1:-1]))   # "$300$": a bare number needs no typesetting
            elif p.startswith('$') and p.endswith('$') and len(p) > 2:
                segs.append(('m', len(jobs), p))
                jobs.append({'tex': p[1:-1], 'display': False})
            else:
                for sg in text_segments(p):
                    if sg[0] == 'm':
                        segs.append(('m', len(jobs), sg[1]))
                        jobs.append({'tex': sg[1], 'display': sg[2]})
                    else:
                        segs.append(sg)
        pieces.append(segs)
    res = []
    if jobs:
        r = subprocess.run(['node', os.path.join(HERE, 'katex_render.js')], input=json.dumps(jobs).encode(),
                           capture_output=True, check=True)
        res = json.loads(r.stdout)
    out = []
    for segs in pieces:
        h = []
        for s in segs:
            if s[0] == 't':
                h.append(html.escape(s[1], quote=False).replace('\n', '<br>'))
            elif s[0] == 'open':
                h.append('<%s>' % s[1])
            elif s[0] == 'close':
                h.append('</%s>' % s[1])
            else:
                rr = res[s[1]]
                if rr['ok']:
                    stats['katex']['ok'] += 1
                    h.append(rr['html'])
                else:
                    stats['katex']['failed'] += 1
                    stats['katex_failed_samples'][s[2][:60]] += 1
                    h.append('<code>' + html.escape(s[2]) + '</code>')
        x = ''.join(h)
        x = re.sub(r'(<br>){3,}', '<br><br>', x)
        x = re.sub(r'^(<br>)+|(<br>)+$', '', x)
        out.append(x.strip())
    return out


# ---------------------------------------------------------------- images (NEET)
def mirror_image(url):
    """Download a remote image into the build; return the relative path or the original URL on failure."""
    ext = '.png'
    m = re.search(r'\.(png|jpe?g|gif|webp|svg)(?:\?|$)', url, re.I)
    if m:
        ext = '.' + m.group(1).lower().replace('jpeg', 'jpg')
    name = hashlib.sha1(url.encode()).hexdigest()[:16] + ext
    cpath = os.path.join(CACHE, 'img', name)
    os.makedirs(os.path.dirname(cpath), exist_ok=True)
    if not os.path.exists(cpath):
        try:
            req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0'})
            with urllib.request.urlopen(req, timeout=30) as r:
                data = r.read()
            with open(cpath, 'wb') as f:
                f.write(data)
        except Exception as e:  # keep remote URL as a fallback
            stats['images']['mirror_failed'] += 1
            return url
    dst = os.path.join(OUTD, 'img', name)
    os.makedirs(os.path.dirname(dst), exist_ok=True)
    if not os.path.exists(dst):
        with open(cpath, 'rb') as a, open(dst, 'wb') as b:
            b.write(a.read())
    stats['images']['mirrored'] += 1
    return 'data/img/' + name


# ---------------------------------------------------------------- collect
# questions: dict exam -> subject -> chapter_slug -> {'name':..,'qs':[...] }
DB = collections.defaultdict(lambda: collections.defaultdict(dict))
CH_ORDER = {}


def add(exam, subject, ch_name, rec, order=None):
    slug = slugify(ch_name)
    chs = DB[exam][subject]
    if slug not in chs:
        chs[slug] = {'name': ch_name.strip(), 'qs': [], 'seen': {}}
        if order is not None:
            CH_ORDER[(exam, subject, slug)] = order
    ch = chs[slug]
    dkey = rec.pop('_dedupe')
    if dkey in ch['seen']:
        prev = ch['seen'][dkey]
        stats[exam]['duplicates_merged'] += 1
        if rec.get('yl') and rec['yl'] != prev.get('yl'):
            al = prev.setdefault('al', [])
            if rec['yl'] not in al and len(al) < 6:
                al.append(rec['yl'])
        if not prev.get('k') and rec.get('k'):
            prev['k'] = rec['k']
        return
    # global dedupe across chapters inside the same exam is not done: same question can be filed in two chapters.
    ch['seen'][dkey] = rec
    ch['qs'].append(rec)


def norm_key(*parts):
    t = ' '.join(p or '' for p in parts)
    t = re.sub(r'\s+', ' ', t).strip().lower()
    return hashlib.sha1(t.encode()).hexdigest()


def year_from(label):
    m = re.search(r'\b(19[5-9]\d|20[0-4]\d)\b', label or '')
    return int(m.group(1)) if m else None


# ---------- glyphs
def load_glyphs():
    defs = {}
    for db in ('jee_pyq_full.db', 'cbse12_one.db'):
        c = sqlite3.connect(os.path.join(DATA, db))
        for gid, mk in c.execute('select glyph_id, markup from mathjax_defs'):
            if gid in defs and defs[gid] != mk:
                raise SystemExit('glyph collision with different markup: ' + gid)
            defs[gid] = mk
    for i, gid in enumerate(sorted(defs)):
        GLYPH_MAP[gid] = 'g' + format(i, 'x')
    return defs


def write_sprite(defs):
    parts = []
    for gid in sorted(defs):
        mk = defs[gid]
        mk = mk.replace('id="%s"' % gid, 'id="%s"' % GLYPH_MAP[gid])
        mk = re.sub(r'\s+', ' ', mk)
        parts.append(mk)
    svg = '<svg xmlns="http://www.w3.org/2000/svg" style="display:none" aria-hidden="true"><defs>' + ''.join(parts) + '</defs></svg>'
    with open(os.path.join(OUTD, 'mjx.svg'), 'w') as f:
        f.write(svg)
    return len(svg)


# ---------- NEET
def build_neet():
    c = sqlite3.connect(os.path.join(DATA, 'neet_pyq.db'))
    names = dict(((s, sl), n) for s, sl, n in c.execute('select subject, slug, name from chapters'))
    rows = c.execute('select id, subject, chapter, year, year_label, question, option_a, option_b, option_c, option_d, '
                     'correct_letter, correct_index, solution, question_image from questions').fetchall()
    texts = []
    recs = []
    for (qid, subj, chap, year, yl, qu, a, b, cc, d, cl, ci, sol, img) in rows:
        stats['neet']['source_rows'] += 1
        opts = [a or '', b or '', cc or '', d or '']
        for i, L in enumerate('ABCD'):
            opts[i] = re.sub(r'^\s*(?:%s\.|\(%s\)|\(%s\)|%s\))\s+' % (L, i + 1, L.lower(), L), '', opts[i])
        qu = qu or ''
        if not year:
            year = year_from(qu)
            qu = re.sub(r'\s*\(NEET\s*\d{4}\)\s*$', '', qu)
            # remove an options list echoed inside the stem
            lines = [ln for ln in qu.split('\n') if not re.match(r'^\s*\(\d\)\s', ln)]
            qu = '\n'.join(lines).strip()
            yl = yl or ('NEET %d' % year if year else '')
        key = cl if cl in ('A', 'B', 'C', 'D') else None
        sol = sol or ''
        if re.fullmatch(r'\s*\$?\d+\$?\s*', sol):   # source placeholder like "$32" instead of a solution
            sol = ''
            stats['neet']['placeholder_solution_removed'] += 1
        # Distrust the key where the source's own solution flags a bonus or names a different option.
        flags = []
        kc = None
        if key and re.search(r'\bbonus\b', sol, re.I):
            kc = {'key': key, 'solution': 'bonus'}
            key = None
            flags.append('bonus')
            stats['neet']['key_dropped_bonus'] += 1
        m = re.search(r'^(?:Correct\s+)?Answer\s*:?\s*\(?([A-D1-4])[\)\.]', sol.strip(), re.I)
        if key and m:
            L = m.group(1).upper()
            L = 'ABCD'['1234'.index(L)] if L in '1234' else L
            if L != key or re.match(r'^Answer:\s*\([A-D]\),\s*\(', sol.strip()):
                stats['neet']['key_dropped_conflict'] += 1
                kc = {'key': key, 'solution': L}
                flags.append('key_conflict')
                key = None
        rec = {'_src': (subj, chap), 'id': sid('neet', qid), 'y': year or None, 'yl': yl or (('NEET %d' % year) if year else ''),
               't': 'mcq', 'k': key, '_img': img, '_ks': 'column' if key else None, '_flags': flags}
        if kc:
            rec['keyConflict'] = kc
        if key:
            k2 = match_final(sol, [re.sub(r'\s+', ' ', o) for o in opts]) if not any('$' in o or '\\' in o for o in opts) else None
            if k2 and k2 != key:
                rec['keyConflict'] = {'key': key, 'solution': k2}
                rec['k'] = None
                flags.append('key_conflict')
                stats['neet']['key_conflict_final_line'] += 1
        recs.append(rec)
        texts.append(qu)
        texts.extend(opts)
        texts.append(sol)
        rec['_n'] = len(texts)
    rendered = render_tex_batch(texts)
    i = 0
    for rec in recs:
        qh, oa, ob, oc, od, sh = rendered[i:i + 6]
        i += 6
        img = rec.pop('_img')
        if img:
            src = mirror_image(img) if img.startswith('http') else img
            qh += '<p class="fig"><img src="%s" alt="Figure" loading="lazy" decoding="async" referrerpolicy="no-referrer"></p>' % html.escape(src)
        rec['q'] = qh
        rec['o'] = [oa, ob, oc, od]
        rec['s'] = sh
        subj, chap = rec.pop('_src')
        rec.pop('_n')
        if not rec['k']:
            rec.pop('k')
        rec['_dedupe'] = norm_key(plain(qh), *[plain(o) for o in rec['o']])
        add('neet', subj, names.get((subj, chap), chap.replace('-', ' ').title()), rec)


# ---------- JEE
JEE_TYPES = {'mcq', 'integer', 'mcqm', 'subjective', 'fill-blanks', 't/f'}


def build_jee():
    c = sqlite3.connect(os.path.join(DATA, 'jee_pyq_full.db'))
    names = {}
    for ex, subj, name in c.execute('select exam, subject, name from jee_chapters'):
        names[(ex, subj, slugify(name))] = name
    cur = c.execute('select qid, exam, subject, chapter, qtype, year, year_label, paper_label, marks, question_html, '
                    'option_a_html, option_b_html, option_c_html, option_d_html, explanation, correct from jee_questions')
    for (qid, exam, subj, chap, qtype, year, yl, pl, marks, qh, oa, ob, oc, od, expl, correct) in cur:
        ex = 'jee-adv' if exam == 'jee-advanced' else 'jee-main'
        st = stats[ex]
        st['source_rows'] += 1
        if qtype not in JEE_TYPES:
            st['qtype_repaired'] += 1
            if chap == subj or not chap:
                chap = qtype
            qtype = None
        if not chap or chap == subj:
            st['dropped_no_chapter'] += 1
            continue
        body = first_chunk(qh or '')
        qhtml = sanitize(body)
        if not plain(qhtml) and '<svg' not in qhtml and '<img' not in qhtml:
            st['dropped_empty_question'] += 1
            continue
        opts_raw = [oa, ob, oc, od]
        has_opts = all(o for o in opts_raw)
        opts = [sanitize(first_chunk(o)) for o in opts_raw] if has_opts else None
        if has_opts and not all((plain(o) or '<svg' in o or '<img' in o) for o in opts):
            st['options_blank_dropped_to_subjective'] += 1
            opts = None
            has_opts = False
        ans_sec = section_after(qh, 'Answer')
        ans_html = sanitize(ans_sec) if ans_sec else ''
        ans_html = re.sub(r'^\s*(<div>)?\s*Correct answer is\s*', r'\1', ans_html).strip()
        if not plain(ans_html) and '<svg' not in ans_html and '<img' not in ans_html:
            ans_html = ''
        exp_sec = section_after(qh, 'Explanation')
        sol_html = sanitize(exp_sec) if exp_sec else ''
        sol_note = None
        if not plain(sol_html) and '<svg' not in sol_html and '<img' not in sol_html:
            sol_html = ''
            e = (expl or '').strip()
            e = re.sub(r'^Correct answer is[^\n]*\n?', '', e).strip()
            if e and e.lower() not in ('currently no explanation available',):
                sol_html = text_to_html(e.replace('[math]', '[…]'))
                sol_note = 'text'  # equations were stripped in the source text
        # key
        key = None
        ks = None
        flags = []
        kc = None
        if has_opts:
            k = (correct or '').replace(',', '').replace(' ', '')
            if not re.fullmatch(r'[A-D]{1,4}', k or ''):
                k = extract_key(expl)
                if k:
                    st['key_from_explanation'] += 1
                    ks = 'solution_statement'
            else:
                st['key_from_column'] += 1
                ks = 'column'
                kx = extract_key(expl)
                if kx and kx != ''.join(sorted(set(k))):
                    kc = {'key': ''.join(sorted(set(k))), 'solution': kx}
            key = ''.join(sorted(set(k))) if k else None
            # cross-check / recover with the solution's final line, using only fully textual options
            txt_opts = [plain(o) if ('<svg' not in o and '<img' not in o) else None for o in opts]
            k2 = match_final(expl, txt_opts) if all(txt_opts) else None
            if key and k2 and len(key) == 1 and k2 != key:
                kc = kc or {'key': key, 'solution': k2}
            if not key and k2:
                key, ks = k2, 'solution_final_match'
                flags.append('fixed_key_from_solution_text')
                st['key_from_solution_final_line'] += 1
            if re.search(r'\bbonus\b', expl or '', re.I):
                if key:
                    kc = {'key': key, 'solution': 'bonus'}
                flags.append('bonus')
            elif kc:
                flags.append('key_conflict')
            if kc:
                st['key_conflict'] += 1
                key = None
            if qtype in (None, 'integer', 'subjective', 'fill-blanks', 't/f'):
                qtype = 'mcqm' if key and len(key) > 1 else 'mcq'
            if qtype == 'mcq' and key and len(key) > 1:
                qtype = 'mcqm'
            t = 'mcqm' if qtype == 'mcqm' else 'mcq'
        else:
            num = re.fullmatch(r'[-+]?\d+(?:\.\d+)?', plain(ans_html)) if ans_html else None
            if num:
                key = plain(ans_html)
                t = 'int'
                st['key_from_answer_section'] += 1
            elif qtype == 'fill-blanks':
                t = 'fib'
            elif qtype == 't/f':
                t = 'tf'
            else:
                t = 'subj' if qtype != 'integer' else 'int'
        y = year or year_from(yl)
        rec = {'id': sid(ex, qid), 'y': y, 'yl': (yl or '').strip(), 't': t, 'q': qhtml, '_flags': flags}
        if opts:
            rec['o'] = opts
        if key:
            rec['k'] = key
            rec['_ks'] = ks or ('answer_section' if t == 'int' else None)
        if kc:
            rec['keyConflict'] = kc
        if ans_html and not (t == 'int' and key) and t not in ('mcq', 'mcqm'):
            rec['a'] = ans_html
        if sol_html:
            rec['s'] = sol_html
        if sol_note:
            rec['sn'] = sol_note
        mk = re.match(r'\+?(\d+)', marks or '')
        if mk:
            rec['m'] = int(mk.group(1))
        rec['_dedupe'] = norm_key(qhtml, *(opts or []))
        st['type_' + t] += 1
        add(ex, subj, names.get((exam, subj, slugify(chap)), chap), rec)


# ---------- CBSE 12
def build_cbse12():
    c = sqlite3.connect(os.path.join(DATA, 'cbse12_one.db'))
    cur = c.execute('select qid, subject, chapter, qtype, year, year_label, set_label, marks, question_html, option_a_html, '
                    'option_b_html, option_c_html, option_d_html, explanation_html, correct, explanation from cbse12_questions')
    st = stats['cbse12']
    for (qid, subj, chap, qtype, year, yl, setl, marks, qh, oa, ob, oc, od, eh, correct, expl) in cur:
        st['source_rows'] += 1
        qhtml = sanitize(first_chunk(qh or ''))
        if not plain(qhtml) and '<svg' not in qhtml and '<img' not in qhtml:
            st['dropped_empty_question'] += 1
            continue
        opts_raw = [oa, ob, oc, od]
        opts = None
        if qtype in ('mcq', 'mcqm') and all(opts_raw):
            opts = [sanitize(first_chunk(o)) for o in opts_raw]
            if not all((plain(o) or '<svg' in o or '<img' in o) for o in opts):
                opts = None
        sol = sanitize(eh) if eh else ''
        if not plain(sol) and '<svg' not in sol and '<img' not in sol:
            sec = section_after(qh, 'Explanation')
            sol = sanitize(sec) if sec else ''
        key = None
        ks = None
        flags = []
        kc = None
        if opts:
            k = (correct or '').strip()
            if re.fullmatch(r'[A-D]', k):
                key = k
                ks = 'column'
                st['key_from_column'] += 1
                kx = extract_key(expl)
                if kx and kx != k:
                    kc = {'key': k, 'solution': kx}
            else:
                k = extract_key(expl)
                if k:
                    key = k
                    ks = 'solution_statement'
                    st['key_from_explanation'] += 1
            txt_opts = [plain(o) if ('<svg' not in o and '<img' not in o) else None for o in opts]
            k2 = match_final(expl, txt_opts) if all(txt_opts) else None
            if key and k2 and len(key) == 1 and k2 != key:
                kc = kc or {'key': key, 'solution': k2}
            if not key and k2:
                key, ks = k2, 'solution_final_match'
                flags.append('fixed_key_from_solution_text')
                st['key_from_solution_final_line'] += 1
            if re.search(r'\bbonus\b', expl or '', re.I):
                if key:
                    kc = {'key': key, 'solution': 'bonus'}
                flags.append('bonus')
            elif kc:
                flags.append('key_conflict')
            if kc:
                st['key_conflict'] += 1
                key = None
            t = 'mcqm' if (qtype == 'mcqm' or (key and len(key) > 1)) else 'mcq'
        else:
            t = 'subj'
        rec = {'id': sid('cbse12', qid), 'y': year or year_from(yl), 'yl': (yl or '').strip(), 't': t, 'q': qhtml,
               '_flags': flags}
        if opts:
            rec['o'] = opts
        if key:
            rec['k'] = key
            rec['_ks'] = ks
        if kc:
            rec['keyConflict'] = kc
        if sol:
            rec['s'] = sol
        mk = re.match(r'\+?(\d+)', marks or '')
        if mk:
            rec['m'] = int(mk.group(1))
        rec['_dedupe'] = norm_key(qhtml, *(opts or []))
        st['type_' + t] += 1
        add('cbse12', subj, chap, rec)


# ---------- CBSE 10
def cbse10_label(yl):
    yl = (yl or '').strip()
    if not yl:
        return None, ''
    y = year_from(yl)
    suffix = ''
    if re.search(r'\bOD\b', yl):
        suffix = ' (Outside Delhi)'
    elif re.search(r'\bD\b', yl):
        suffix = ' (Delhi)'
    elif re.search(r'\bAI\b', yl):
        suffix = ' (All India)'
    return y, ('CBSE %d%s' % (y, suffix)) if y else yl


def nrm(s):
    return re.sub(r'[^a-z0-9]+', '', (s or '').lower())


C10_YEAR = re.compile(r'\((?:[^()]*?)\b((?:19|20)\d\d)(?:\s*\w{1,2})?[^()]*\)\s*\.?\s*$')


C10_NAV = re.compile(r'(?mi)^\s*(?:CBSE Class 10 [\w ]+ – More Resources|NCERT Solutions for Class|NCERT Exemplar Class|'
                     r'CBSE Class 10 Previous Year|Class 10 [\w ]+ Important Questions|RD Sharma Class|Filed Under|-->|'
                     r'Important Questions for Class \d+|advertisement\s*$|(?:Very )?Short Answer Type|Long Answer Type)')


C10_NEXT = re.compile(r'\s*(?:\((?:19|20)\d\d\)\s*)?\bAnswer (?:the )?(?:following )?questions?\s*(?:numbers?|nos?\.?)?\s*\d+\s*(?:-|–|to|and)\s*\d+', re.I)


def cbse10_tex_batch(texts):
    """CBSE 10 source is plain text with inline LaTeX as \\( .. \\). Typeset it with KaTeX."""
    prepped = []
    for t in texts:
        t = (t or '').replace('$', '\ue000').replace('\u00ac', '')
        t = re.sub(r'\\\((.+?)\\\)', lambda m: '$' + m.group(1).strip() + '$', t, flags=re.S)
        t = re.sub(r'\\\[(.+?)\\\]', lambda m: '$$' + m.group(1).strip() + '$$', t, flags=re.S)
        prepped.append(t)
    out = render_tex_batch(prepped)
    return [h.replace('\ue000', '$') for h in out]


def build_cbse10():
    c = sqlite3.connect(os.path.join(DATA, 'cbse10_one.db'))
    order = {}
    for i, (subj, name) in enumerate(c.execute('select subject, name from cbse10_chapters order by rowid')):
        order[(subj, name)] = i
    st = stats['cbse10']
    pending = []   # (rec, subj, chap, [texts])
    for (qid, subj, chap, qu, ans, yl) in c.execute('select id, subject, chapter, question, answer, year_label from cbse10_questions'):
        st['source_rows'] += 1
        qu = fix_txt(qu or '').replace('\r\n', '\n').strip()
        ans = fix_txt(ans or '').replace('\r\n', '\n').strip()
        if not qu:
            st['dropped_empty_question'] += 1
            continue
        junk = False
        m = C10_NAV.search(ans)
        if m:   # site navigation / the next question leaked into the answer: cut it off
            ans = ans[:m.start()].rstrip()
            junk = True
        m = C10_NEXT.search(ans)
        if m:   # "Answer question numbers 41 to 44 on the basis of …" (the next case-based passage) leaked in
            ans = ans[:m.start()].rstrip()
            junk = True
        q2 = re.sub(r'(?mi)^\s*advertisement\s*$\n?', '', qu)
        junk |= q2 != qu
        qu = q2
        y, label = cbse10_label(yl)
        if not y:
            m = C10_YEAR.search(qu)
            if m:
                y = int(m.group(1))
                label = 'CBSE %d' % y
                st['year_from_stem'] += 1
        rec = {'id': sid('cbse10', qid), 'y': y, 'yl': label, 't': 'subj', '_flags': []}
        flags = rec['_flags']
        if junk:
            flags.append('fixed_html_junk')
            st['nav_junk_removed'] += 1
        letter, rest = audit.answer_letters(ans)
        sp = audit.parse_text_options(qu)
        if sp and sp['style'] not in ('la', 'ua', 'lb'):
            sp = None
        is_ar = bool(audit.AR_RE.search(qu))
        stem = opts = None
        if is_ar:
            # Standard Assertion-Reason: keep the given options when complete, else restore the fixed four.
            if sp and audit.options_look_real(sp['stem'], sp['opts'], True) and all(len(o) > 12 for o in sp['opts']) \
                    and re.search(r'\bfalse\b|\btrue\b', sp['opts'][3], re.I):
                stem, opts = sp['stem'], sp['opts']
            else:
                m = re.search(r'\(\s*a\s*\)\s*Both\b', qu)
                stem = (qu[:m.start()] if m else qu).strip()
                if re.search(r'\bReason\b', stem):
                    opts = list(audit.AR_OPTIONS)
                    flags.append('fixed_ar_options_restored')
                    st['ar_options_restored'] += 1
        elif sp and audit.options_look_real(sp['stem'], sp['opts'], letter is not None):
            stem, opts = sp['stem'], list(sp['opts'])
        elif sp and len(audit.SUBPART_ANS.findall(ans)) < 2 and not audit.QVERB.match(sp['opts'][0]):
            flags.append('options_in_stem')
        key = ks = None
        if opts:
            m = audit.YEAR_TAIL.search(opts[3])
            if m:
                opts[3] = opts[3][:m.start()].strip()
            d, trimmed = audit.trim_option_tail(opts)
            if trimmed:
                opts[3] = d
                flags.append('fixed_option_tail_trimmed')
            opts = [re.sub(r'\s*\n\s*', ' ', o).strip() for o in opts]
            if letter and all(ord(L) - 65 < len(opts) for L in letter):
                first = (rest or '').strip().split('\n')[0]
                other = [i for i, o in enumerate(opts) if nrm(o) and nrm(first) == nrm(o)]
                if other and 'ABCD'[other[0]] not in letter:
                    flags.append('key_conflict')
                    rec['keyConflict'] = {'key': letter, 'solution': 'ABCD'[other[0]]}
                    st['key_conflict'] += 1
                else:
                    key, ks = letter, 'answer_letter'
                    flags.append('fixed_key_from_answer')
            elif ans:
                first = nrm(ans.split('\n')[0])
                hit = [i for i, o in enumerate(opts) if nrm(o) and first == nrm(o)]
                if len(hit) == 1:
                    key, ks = 'ABCD'[hit[0]], 'answer_text'
                    flags.append('fixed_key_from_answer')
            rec['t'] = 'mcqm' if key and len(key) > 1 else 'mcq'
            flags.append('fixed_options_parsed')
            st['mcq_parsed'] += 1
            if key:
                rec['k'] = key
                rec['_ks'] = ks
                st['key_from_answer_' + ks.split('_')[1]] += 1
        texts = [stem if opts else qu] + (opts or []) + [ans]
        if any('\\(' in x or '\\[' in x for x in texts):
            flags.append('fixed_latex_rendered')
        rec['_dedupe'] = norm_key(qu)
        st['type_' + rec['t']] += 1
        pending.append((rec, subj, chap, texts, bool(opts)))
    allt = [t for p in pending for t in p[3]]
    rendered = cbse10_tex_batch(allt)
    i = 0
    for rec, subj, chap, texts, has_o in pending:
        part = rendered[i:i + len(texts)]
        i += len(texts)
        rec['q'] = part[0]
        if has_o:
            rec['o'] = part[1:-1]
        if part[-1]:
            rec['s'] = part[-1]
        add('cbse10', subj, chap or 'Miscellaneous', rec, order=order.get((subj, chap), 999))


# ---------------------------------------------------------------- write
def eligible(r):
    return bool(r.get('testable'))


EXAM_MARKS = {'neet': 4, 'cbse10': None}   # fixed exam schemes where the source has no marks column
AUDIT = {'drops': [], 'flags': []}          # filled by audit_all(); written by write_audit()


def fix_raw_tex_options():
    """Some JEE/CBSE 12 options are bare TeX source (no tags, e.g. '\\sec ^2\\left(...)'). Typeset them."""
    jobs = []
    for ex_id, subs in DB.items():
        if ex_id not in ('jee-main', 'jee-adv', 'cbse12'):
            continue
        for chs in subs.values():
            for ch in chs.values():
                for r in ch['qs']:
                    for i, o in enumerate(r.get('o') or []):
                        if '<' not in o and re.search(r'\\[a-zA-Z]+', o) and audit.RAW_TEX.search(o):
                            jobs.append((r, i, html.unescape(o)))
    if not jobs:
        return
    out = render_tex_batch(['$' + t + '$' for _, _, t in jobs])
    for (r, i, t), h in zip(jobs, out):
        if '<code>' not in h:
            r['o'][i] = h
            r.setdefault('_flags', []).append('fixed_latex_rendered')
            stats['tex_options_rendered']['ok'] += 1


def audit_all():
    """Classify and flag every question; drop only unusable ones (logged)."""
    fix_raw_tex_options()
    for ex_id, subs in DB.items():
        for subj, chs in subs.items():
            for slug, ch in chs.items():
                keep = []
                for r in ch['qs']:
                    verdict, why = audit.finalize(r, ex_id, OUTD)
                    if verdict == 'drop':
                        AUDIT['drops'].append({'id': r['id'], 'exam': ex_id, 'subject': subj, 'chapter': ch['name'],
                                               'reason': why, 'text': audit.plain(r.get('q', ''))[:160]})
                        stats[ex_id]['dropped_' + why] += 1
                        continue
                    if not r.get('marks'):
                        if EXAM_MARKS.get(ex_id):
                            r['marks'] = EXAM_MARKS[ex_id]
                        elif ex_id == 'cbse10' and r['isMcq']:
                            r['marks'] = 1   # CBSE objective items carry 1 mark
                    for k in [k for k in r if k.startswith('_')]:
                        r.pop(k)
                    for fl in r.get('flags', []):
                        AUDIT['flags'].append((r['id'], ex_id, subj, ch['name'], fl))
                    keep.append(r)
                ch['qs'] = keep


def sort_key(r):
    return (-(r.get('y') or 0), r.get('yl') or '', r['id'])


def write_all():
    import shutil
    for sub in ('q', 'pool'):
        p = os.path.join(OUTD, sub)
        if os.path.exists(p):
            shutil.rmtree(p)
    ids = set()
    index = {'version': time.strftime('%Y%m%d%H%M'), 'schema': 2, 'kinds': audit.KINDS, 'exams': []}
    total_bytes = 0
    for ex_id, short, long_ in EXAMS:
        subs = DB.get(ex_id, {})
        exo = {'id': ex_id, 'name': short, 'full': long_, 'subjects': [], 'n': 0, 'k': 0}
        pool = []
        for si, subj in enumerate(sorted(subs, key=lambda s: SUBJ_ORDER.index(s) if s in SUBJ_ORDER else 99)):
            chs = subs[subj]
            so = {'id': subj, 'name': SUBJ_NAMES.get(subj, subj.title()), 'chapters': [], 'n': 0, 'k': 0}
            if ex_id == 'cbse10':
                ordered = sorted(chs, key=lambda sl: (CH_ORDER.get((ex_id, subj, sl), 999), chs[sl]['name']))
            else:
                ordered = sorted(chs, key=lambda sl: chs[sl]['name'].lower())
            for ci, slug in enumerate(ordered):
                ch = chs[slug]
                qs = sorted(ch['qs'], key=sort_key)
                if not qs:
                    continue
                for r in qs:
                    if r['id'] in ids:
                        r['id'] = sid(ex_id, r['id'], 'x')
                    ids.add(r['id'])
                chunks = []
                cur, size = [], 0
                for r in qs:
                    b = len(json.dumps(r, ensure_ascii=False, separators=(',', ':')).encode())
                    if cur and (size + b > CHUNK_BYTES or len(cur) >= CHUNK_MAX_Q):
                        chunks.append(cur)
                        cur, size = [], 0
                    cur.append(r)
                    size += b
                if cur:
                    chunks.append(cur)
                d = os.path.join(OUTD, 'q', ex_id, subj)
                os.makedirs(d, exist_ok=True)
                for n, chunk in enumerate(chunks):
                    payload = json.dumps(chunk, ensure_ascii=False, separators=(',', ':'))
                    total_bytes += len(payload.encode())
                    with open(os.path.join(d, '%s.%d.json' % (slug, n)), 'w') as f:
                        f.write(payload)
                    for r in chunk:
                        if eligible(r):
                            pool.append([r['id'], si, len(so['chapters']), r.get('y') or 0, r['t'], n, r.get('m') or 0,
                                         r['kind']])
                years = sorted({r['y'] for r in qs if r.get('y')})
                k = sum(1 for r in qs if eligible(r))
                types = collections.Counter(r['t'] for r in qs)
                kinds = collections.Counter(r['kind'] for r in qs)
                kt = collections.Counter(r['kind'] for r in qs if r['testable'])
                mcq = sum(1 for r in qs if r['isMcq'])
                mcqT = sum(1 for r in qs if r['isMcq'] and r['testable'])
                so['chapters'].append({'id': slug, 'name': ch['name'], 'n': len(qs), 'k': k, 'c': len(chunks),
                                       'y': [years[0], years[-1]] if years else None, 't': dict(types),
                                       'kinds': dict(kinds), 'kt': dict(kt), 'mcq': mcq, 'mcqT': mcqT,
                                       'flagged': sum(1 for r in qs if any(f in audit.TEST_BLOCKING for f in r.get('flags', [])))})
                so['n'] += len(qs)
                so['k'] += k
                for kk, v in kinds.items():
                    so.setdefault('kinds', collections.Counter())[kk] += v
                for kk, v in kt.items():
                    so.setdefault('kt', collections.Counter())[kk] += v
                so['mcq'] = so.get('mcq', 0) + mcq
                so['mcqT'] = so.get('mcqT', 0) + mcqT
            so['kinds'] = dict(so.get('kinds', {}))
            so['kt'] = dict(so.get('kt', {}))
            so.setdefault('mcq', 0)
            so.setdefault('mcqT', 0)
            exo['subjects'].append(so)
            exo['n'] += so['n']
            exo['k'] += so['k']
            for key in ('kinds', 'kt'):
                for kk, v in so[key].items():
                    exo.setdefault(key, {}).setdefault(kk, 0)
                    exo[key][kk] += v
            exo['mcq'] = exo.get('mcq', 0) + so['mcq']
            exo['mcqT'] = exo.get('mcqT', 0) + so['mcqT']
        years = sorted({p[3] for p in pool if p[3]})
        exo['years'] = [years[0], years[-1]] if years else None
        index['exams'].append(exo)
        os.makedirs(os.path.join(OUTD, 'pool'), exist_ok=True)
        with open(os.path.join(OUTD, 'pool', ex_id + '.json'), 'w') as f:
            json.dump(pool, f, separators=(',', ':'))
    with open(os.path.join(OUTD, 'index.json'), 'w') as f:
        json.dump(index, f, ensure_ascii=False, separators=(',', ':'))
    return index, total_bytes


def write_audit():
    """Machine-readable audit outputs (consumed by tools/audit_report.py)."""
    import csv
    with open(os.path.join(WORK, 'audit_flags.csv'), 'w', newline='') as f:
        w = csv.writer(f)
        w.writerow(['id', 'exam', 'subject', 'chapter', 'issue', 'severity'])
        for qid, ex, subj, ch, fl in AUDIT['flags']:
            w.writerow([qid, ex, subj, ch, fl, audit.ISSUES.get(fl, ('?',))[0]])
        for d in AUDIT['drops']:
            w.writerow([d['id'], d['exam'], d['subject'], d['chapter'], d['reason'], 'drop'])
    with open(os.path.join(APP, '.cache', 'audit_drops.json'), 'w') as f:
        json.dump(AUDIT['drops'], f, ensure_ascii=False, indent=1)


def main():
    os.makedirs(OUTD, exist_ok=True)
    t0 = time.time()
    defs = load_glyphs()
    sprite = write_sprite(defs)
    print('glyphs', len(defs), 'sprite bytes', sprite)
    build_neet(); print('neet done', round(time.time() - t0))
    build_cbse10(); print('cbse10 done', round(time.time() - t0))
    build_cbse12(); print('cbse12 done', round(time.time() - t0))
    build_jee(); print('jee done', round(time.time() - t0))
    audit_all(); print('audit done', round(time.time() - t0))
    index, total = write_all()
    write_audit()
    rep = {'exams': {}, 'question_bytes': total, 'missing_glyph_refs': sum(missing_glyphs.values()),
           'katex': dict(stats['katex']), 'katex_failed_samples': stats['katex_failed_samples'].most_common(40),
           'images': dict(stats['images'])}
    for ex in index['exams']:
        rep['exams'][ex['id']] = {'questions': ex['n'], 'test_eligible': ex['k'],
                                  'chapters': sum(len(s['chapters']) for s in ex['subjects']),
                                  'by_subject': {s['name']: [s['n'], s['k']] for s in ex['subjects']},
                                  'build': dict(stats[ex['id']])}
    with open(os.path.join(OUTD, 'stats.json'), 'w') as f:
        json.dump(rep, f, indent=1)
    print(json.dumps(rep, indent=1))
    if missing_glyphs:
        print('missing glyphs sample', missing_glyphs.most_common(5))


if __name__ == '__main__':
    main()

"""Question audit: type classification, options-in-stem parsing, key checks and quality flags.

Used by build_data.py. Every question that reaches the app passes through `finalize()`, which adds:
  kind      normalized type (see KINDS)
  isMcq     True when the question is answered by picking option(s)
  testable  True when it has a trustworthy key, is gradable and has no test-blocking flag
  marks     marks, where the source or the exam's fixed scheme gives them
  keySource where the key came from (see KEY_SOURCES)
  flags     list of issue codes (only when there are any)

Nothing here invents an answer.
"""
import collections, html, os, re

KINDS = ['mcq', 'mcqm', 'numerical', 'assertion-reason', 'match', 'true-false', 'fill-blank',
         'subjective-short', 'subjective-long', 'case-based']

# issue code -> (severity, description). 'major' issues keep a question out of tests.
ISSUES = {
    'empty_stem': ('drop', 'question text is empty and has no figure'),
    'unusable_missing_data': ('drop', 'question relies on a figure/table missing from the source and has no answer or solution'),
    'options_missing': ('major', 'reads as a choice question but the options are not in the source'),
    'option_blank': ('major', 'one or more options are empty'),
    'duplicate_options': ('major', 'two or more options are identical'),
    'option_equals_stem': ('major', 'an option repeats the question text'),
    'math_placeholder': ('major', 'question/options contain an unrendered [math] placeholder'),
    'raw_latex': ('major', 'question/options show raw LaTeX that could not be rendered'),
    'broken_image': ('major', 'question/options reference an image with no usable source'),
    'key_conflict': ('major', 'the source solution names a different option than the key'),
    'bonus': ('major', 'the source marks the question as bonus / dropped'),
    'key_out_of_range': ('major', 'the key names an option that does not exist'),
    'missing_figure': ('major', 'question refers to a figure, graph or table that is missing from the source'),
    'truncated': ('major', 'question or options are cut off in the source'),
    'options_in_stem': ('minor', 'stem contains (A)-(D) style items that were left in place (sub-parts or unparseable)'),
    'latex_fallback': ('minor', 'a formula failed to typeset and is shown as code'),
    'solution_equations_missing': ('minor', 'solution text lost its equations in the source ([…] gaps)'),
    'html_junk': ('minor', 'leftover scraper text/HTML was found (removed where safe)'),
    'solution_refers_elsewhere': ('minor', 'the source answer only says "Refer to answer N" (that answer is not linked)'),
    'no_solution': ('minor', 'no answer or solution in the source'),
    'no_key': ('minor', 'choice/numerical question without a trustworthy key (practice only)'),
    # fixes (recorded so they can be counted; not problems any more)
    'fixed_options_parsed': ('fix', 'options were parsed out of the question text'),
    'fixed_ar_options_restored': ('fix', 'standard Assertion-Reason options restored (source truncated them)'),
    'fixed_option_tail_trimmed': ('fix', 'text from the next item that leaked into the last option was trimmed'),
    'fixed_latex_rendered': ('fix', 'inline LaTeX \\(..\\) in plain-text source typeset with KaTeX'),
    'fixed_key_from_answer': ('fix', 'key read from the source answer ("(b) …")'),
    'fixed_key_from_solution_text': ('fix', 'key read by matching the solution\'s final line to exactly one option'),
    'fixed_html_junk': ('fix', 'leftover scraper text removed'),
}
TEST_BLOCKING = {k for k, v in ISSUES.items() if v[0] in ('major', 'drop')}

KEY_SOURCES = {
    'column': 'the source\'s answer-key column',
    'solution_statement': 'an explicit sentence in the source solution ("the correct option is (B)")',
    'answer_section': 'the source\'s own "Correct answer is N" section (numerical)',
    'answer_letter': 'the source answer starts with the option letter ("(b) …", "Answer: (c)")',
    'answer_text': 'the source answer\'s first line equals one option\'s text exactly',
    'solution_final_match': 'the solution\'s final line ends with exactly one option\'s full text',
}

AR_OPTIONS = [
    'Both (A) and (R) are true and (R) is the correct explanation of (A).',
    'Both (A) and (R) are true, but (R) is not the correct explanation of (A).',
    '(A) is true, but (R) is false.',
    '(A) is false, but (R) is true.',
]

SVG_RE = re.compile(r'<svg.*?</svg>', re.S)
KATEX_RE = re.compile(r'<span class="katex.*?</span></span></span>', re.S)


def plain(h, math='⟨m⟩'):
    t = SVG_RE.sub(' %s ' % math, h or '')
    t = re.sub(r'<span class="katex-mathml">.*?</span>', ' ', t, flags=re.S)
    t = re.sub(r'<annotation.*?</annotation>', ' ', t, flags=re.S)
    t = re.sub(r'<[^>]+>', ' ', t)
    t = html.unescape(t)
    return re.sub(r'\s+', ' ', t).strip()


def text_only(h):
    """Plain text with no math placeholder at all (for raw-LaTeX/junk scans)."""
    t = SVG_RE.sub(' ', h or '')
    t = re.sub(r'<math.*?</math>', ' ', t, flags=re.S)
    t = re.sub(r'<code>.*?</code>', ' ', t, flags=re.S)
    t = re.sub(r'<[^>]+>', ' ', t)
    return html.unescape(t)


def has_media(h):
    return bool(h) and ('<svg' in h or '<img' in h or '<table' in h or 'class="katex' in h)


def nrm(s):
    return re.sub(r'[^a-z0-9]+', '', (s or '').lower())


# ------------------------------------------------------------ options in plain text
STYLES = [
    ('la', r'\(\s*([a-d])\s*\)'),
    ('ua', r'\(\s*([A-D])\s*\)'),
    ('lb', r'(?<![\w(\'’])([a-d])\)'),
    ('ud', r'(?<![\w(])([A-D])\.(?=\s)'),
    ('num', r'\(\s*([1-4])\s*\)'),
]
QVERB = re.compile(
    r'^(?:what|why|how|which|when|where|who|whom|whose|name|write|state|define|explain|describe|draw|give|list|'
    r'mention|find|calculate|identify|show|prove|discuss|compare|suggest|distinguish|differentiate|trace|determine|'
    r'evaluate|derive|illustrate|justify|account|construct|solve|express|obtain|verify|draw|label|complete|balance|'
    r'convert|predict|analyse|analyze|examine|elaborate|highlight|enumerate|classify|arrange|deduce|represent)\b', re.I)
INSTR_STEM = re.compile(
    r'(?:^|[.:?]\s+|^\s*\(?(?:[a-e]|i{1,3}|iv)\)\s*)(?:define|name|give reasons?|write|state|explain|draw|differentiate|distinguish|compare|'
    r'convert|how (?:do|will|can|would) you|answer the following|complete|balance|describe|list|mention|'
    r'what (?:is|are) meant|find|calculate|show that|prove|account for|discuss|identify the|suggest)\b', re.I)
SUBPART_ANS = re.compile(r'(?m)^\s*\(\s*([a-e])\s*\)')


def _markers(text, pat):
    out = []
    for m in re.finditer(pat, text):
        i = m.start()
        prev = text[max(0, i - 1):i]
        if i == 0 or prev in ('\n', ' ', '\t', ':', '?', '.', '—', '-', '–'):
            out.append((m.group(1).lower(), m.start(), m.end()))
    return out


def parse_text_options(text):
    """Find a final a-b-c-d marker chain in plain text. Returns dict(style, stem, opts, tail) or None."""
    best = None
    for style, pat in STYLES:
        ms = _markers(text, pat)
        letters = 'abcd' if style != 'num' else '1234'
        pos = {}
        for L, s, e in ms:
            pos.setdefault(L, []).append((s, e))
        if not all(L in pos for L in letters):
            continue
        # last d, then the last c before it, etc.
        chain = []
        lim = len(text) + 1
        ok = True
        for L in reversed(letters):
            cand = [p for p in pos[L] if p[0] < lim]
            if not cand:
                ok = False
                break
            chain.append(cand[-1])
            lim = cand[-1][0]
        if not ok:
            continue
        chain.reverse()
        nxt = {'la': 'e', 'ua': 'E', 'lb': 'e', 'ud': 'E', 'num': '5'}[style]
        after_d = text[chain[3][1]:]
        if re.search({'la': r'\(\s*e\s*\)', 'ua': r'\(\s*E\s*\)', 'lb': r'(?<![\w(])e\)', 'ud': r'(?<![\w(])E\.\s',
                      'num': r'\(\s*5\s*\)'}[style], after_d):
            continue  # (e) exists -> a list of sub-parts, not four options
        stem = text[:chain[0][0]].strip()
        opts = []
        for i in range(4):
            end = chain[i + 1][0] if i < 3 else len(text)
            opts.append(text[chain[i][1]:end].strip())
        best = {'style': style, 'stem': stem, 'opts': opts}
        break
    return best


YEAR_TAIL = re.compile(r'\s*\((?:[^()]*\b(?:19|20)\d\d[^()]*|Board Question|NCERT[^()]*)\)\s*\.?\s*$')


def options_look_real(stem, opts, ans_says_letter):
    """Heuristic: are these four segments answer choices (True) or sub-parts of a written question (False)?"""
    raw_opts = list(opts)
    opts = list(opts)
    opts[3] = trim_option_tail(opts)[0]
    if not stem or not all(o.strip() for o in opts):
        return False
    if any(len(o) > 260 for o in opts):
        return False
    if any(o.rstrip().endswith('?') for o in opts):
        return False
    if sum(1 for o in opts if QVERB.match(o.strip())) >= 1:
        return False
    if ans_says_letter:
        return True
    if re.match(r'^\s*\(?(?:i|a|1)\)', stem) or trim_option_tail(raw_opts)[1]:
        return False   # stem opens a list of sub-parts, or more text follows (d): a written question
    if INSTR_STEM.search(stem) and not re.search(r'correct|which of the following|choose|select', stem, re.I):
        return False
    return True


def trim_option_tail(opts):
    """The last option sometimes swallows the next item's passage. Trim at a sentence end."""
    others = max(len(o) for o in opts[:3])
    d = opts[3]
    if len(d) > max(3 * others, 120):
        m = re.search(r'^(.{1,%d}?[.;])\s+[A-Z]' % (2 * others + 60), d, re.S)
        if m:
            return m.group(1).rstrip('.;').strip() if not m.group(1).endswith('.') else m.group(1).strip(), True
        m = re.match(r'^([^\n]{1,%d})\n' % (2 * others + 60), d)
        if m:
            return m.group(1).strip(), True
    return d, False


ANS_LETTER = re.compile(
    r'^\s*(?:Ans(?:wer)?\s*[.:\-–]?\s*)?(?:Option\s*)?\(\s*([a-d])((?:\s*[,&]\s*[a-d]|\s+and\s+[a-d])*)\s*\)\s*[:.\-–]?\s*(.*)$',
    re.S | re.I)


def answer_letters(ans):
    """('B', rest) / ('CD', rest) when the answer opens with an option letter, else (None, None)."""
    m = ANS_LETTER.match(ans or '')
    if not m:
        return None, None
    letters = {m.group(1).upper()} | {x.upper() for x in re.findall(r'[a-d]', m.group(2) or '', re.I)}
    rest = m.group(3) or ''
    # A second line opening with another letter means the answer is split into sub-parts.
    other = {x.upper() for x in SUBPART_ANS.findall(rest)} - letters
    if other:
        return None, None
    return ''.join(sorted(letters)), rest


# ------------------------------------------------------------ kind detection
AR_RE = re.compile(r'\bAssertion\b[\s\S]{0,1200}\bReason\b', re.I)
STMT_AR_RE = re.compile(r'Statement[- ]?(?:1|I)\b[\s\S]*Statement[- ]?(?:2|II)\b', re.I)
MATCH_RE = re.compile(r'\bmatch(?:ing)?\b[\s\S]{0,80}\b(?:list|column|entries|items|following)|\bList[- ]?I\b[\s\S]{0,400}\bList[- ]?II\b|'
                      r'\bColumn[- ]?I\b[\s\S]{0,400}\bColumn[- ]?II\b', re.I)
CASE_RE = re.compile(r'\bread the (?:following|given) (?:passage|paragraph|case|text|source|extract|information)|'
                     r'\bcase[- ]?(?:study|based)\b|\bstudy the (?:following|given) (?:passage|case|table|data)[\s\S]{0,60}answer|'
                     r'\bparagraph for (?:question|the following)|\bpassage\b[\s\S]{0,40}\banswer the (?:following|questions)', re.I)
FIG_RE = re.compile(r'\b(?:(?:shown|given|drawn|depicted|represented)\s+(?:in|by)\s+(?:the\s+)?(?:above\s+|adjoining\s+|following\s+|given\s+|below\s+)?'
                    r'(?:fig(?:ure)?|diagram|graph|circuit|table|picture|map)|'
                    r'(?:in|from|using)\s+the\s+(?:given\s+|above\s+|following\s+|adjoining\s+|adjacent\s+)(?:fig(?:ure)?|diagram|graph|circuit|picture)\b|'
                    r'(?:fig(?:ure)?|diagram|graph)\s+(?:given\s+)?(?:below|above|shows|alongside)|'
                    r'(?:following|given)\s+(?:frequency\s+)?(?:table|data|distribution)\s*[:.]?\s*$)', re.I)


def detect_kind(rec, exam, stem_plain, ans_plain):
    t = rec['t']
    has_o = bool(rec.get('o'))
    if t == 'int':
        return 'numerical'
    if t == 'tf':
        return 'true-false'
    if t == 'fib':
        return 'fill-blank'
    if has_o:
        if AR_RE.search(stem_plain) or (STMT_AR_RE.search(stem_plain) and any(
                re.search(r'correct explanation', plain(o), re.I) for o in rec['o'])):
            return 'assertion-reason'
        if MATCH_RE.search(stem_plain):
            return 'match'
        if exam in ('cbse10', 'cbse12') and CASE_RE.search(stem_plain):
            return 'case-based'
        return 'mcqm' if t == 'mcqm' else 'mcq'
    # written answer
    if CASE_RE.search(stem_plain) and exam in ('cbse10', 'cbse12'):
        return 'case-based'
    if re.search(r'\btrue or false\b|\bstate (?:whether|true)\b', stem_plain, re.I) and len(stem_plain) < 400:
        return 'true-false'
    if re.search(r'_{3,}|\bfill in the blank', stem_plain, re.I):
        return 'fill-blank'
    if MATCH_RE.search(stem_plain):
        return 'match'
    m = rec.get('m') or rec.get('marks')
    if exam.startswith('jee'):
        return 'subjective-long'
    if m:
        return 'subjective-short' if m <= 3 else 'subjective-long'
    # CBSE 10 has no marks: judge by the length of the model answer and the number of sub-parts
    subparts = len(set(re.findall(r'(?:^|\s)\(\s*([a-e]|i{1,3}|iv|v)\s*\)', stem_plain)))
    return 'subjective-short' if (len(ans_plain) < 450 and subparts < 3) else 'subjective-long'


# ------------------------------------------------------------ flags
JUNK_PATTERNS = [
    (re.compile(r'\b(?:Check Answer|Show Answer|Hide Answer|Mark for review|Not Answered|Report Error)\b', re.I), True),
    (re.compile(r'&amp;nbsp;'), True),
    (re.compile(r'Â(?=\s)|Ã[\x80-\xbf]|â€[™œ\x9d“”]'), False),
    (re.compile(r'&lt;/?(?:div|span|p|br|img|svg)\b'), False),
    (re.compile(r'</?mjx-[\w-]*'), False),
]
RAW_TEX = re.compile(r'\\(?:frac|dfrac|sqrt|times|alpha|beta|gamma|theta|lambda|mu|pi|sigma|omega|Delta|left|right|cdot|'
                     r'mathrm|text|vec|overline|int|sum|lim|infty|le|ge|neq|rightarrow|circ)\b|\\\(|\\\)|\\\[|\\\]|\$[^$\s][^$]*\$')


def clean_junk(h):
    """Remove scraper leftovers that are safe to drop. Returns (html, changed)."""
    o = h or ''
    h = re.sub(r'\s*\b(?:Check Answer|Show Answer|Hide Answer|Mark for review|Report Error)\b\s*', ' ', o, flags=re.I)
    h = h.replace('&amp;nbsp;', ' ')
    return h, h != o


def img_ok(h, out_dir):
    for src in re.findall(r'<img[^>]*\ssrc="([^"]*)"', h or ''):
        src = html.unescape(src)
        if not src.strip() or src.startswith('data:') and len(src) < 100:
            return False
        if not src.startswith(('http://', 'https://', 'data:')):
            if not os.path.exists(os.path.join(out_dir, '..', src)) and not os.path.exists(os.path.join(out_dir, src)):
                return False
    return True


def collect_flags(rec, exam, out_dir):
    f = []
    q = rec.get('q') or ''
    o = rec.get('o') or []
    s = rec.get('s') or ''
    qp = plain(q)
    if not qp and not has_media(q):
        f.append('empty_stem')
    t = rec['t']
    if t in ('mcq', 'mcqm') and len(o) < 2:
        f.append('options_missing')
    if not o and re.search(r'(?:from|among) the (?:options|choices|codes) given below|choose the correct (?:answer|option|code)|'
                           r'select the correct (?:answer|option)|correct (?:option|answer) is\s*:?\s*$', qp, re.I):
        f.append('options_missing')
    if o:
        ops = [plain(x) for x in o]
        if any(not p and not has_media(x) for p, x in zip(ops, o)):
            f.append('option_blank')
        keyed = [re.sub(r'\s+|&nbsp;|\u2003|\u200b', '', x) for x in o]
        if len(set(keyed)) < len(keyed) and all(keyed):
            f.append('duplicate_options')
        qn = re.sub(r'\s+|&nbsp;|\u2003|\u200b', '', q)
        if any(k == qn for k in keyed):
            f.append('option_equals_stem')
    blob = q + ' ' + ' '.join(o)
    if '[math]' in blob or '[…]' in text_only(blob):
        f.append('math_placeholder')
    if RAW_TEX.search(text_only(blob)):
        f.append('raw_latex')
    if '<code>' in blob or '<code>' in s:
        f.append('latex_fallback')
    if not img_ok(blob, out_dir):
        f.append('broken_image')
    for pat, _ in JUNK_PATTERNS:
        if pat.search(blob):
            f.append('html_junk')
            break
    k = rec.get('k')
    if k and o and t in ('mcq', 'mcqm'):
        if any(ord(ch) - 65 >= len(o) for ch in k):
            f.append('key_out_of_range')
    # svg in this data is MathJax (formula) output, never a figure; only <img>/<table> carry figures and data
    if FIG_RE.search(qp) and '<img' not in blob and '<table' not in blob:
        f.append('missing_figure')
    if exam == 'cbse10' and re.search(r'(?:following|given|below)\s*:?\s*$', qp, re.I) and '<table' not in q and '<img' not in q and not o:
        f.append('truncated')
    if rec.get('sn') == 'text' or '[…]' in text_only(s):
        f.append('solution_equations_missing')
    if re.search(r'\bRefer (?:to )?(?:answer|ans\.?|Q(?:uestion)?\.?|NCERT)\s*(?:No\.?\s*)?\d', plain(s), re.I):
        f.append('solution_refers_elsewhere')
    if not plain(s) and not has_media(s) and not rec.get('a'):
        f.append('no_solution')
    if t in ('mcq', 'mcqm', 'int') and not k:
        f.append('no_key')
    return f


def finalize(rec, exam, out_dir):
    """Add kind/isMcq/testable/marks/keySource/flags. Returns ('drop', reason) or ('ok', None)."""
    extra = rec.pop('_flags', [])
    changed = False
    for fld in ('q', 's', 'a'):
        if rec.get(fld):
            rec[fld], c = clean_junk(rec[fld])
            changed |= c
    if rec.get('o'):
        for i, x in enumerate(rec['o']):
            rec['o'][i], c = clean_junk(x)
            changed |= c
    if changed:
        extra.append('fixed_html_junk')
    qp = plain(rec.get('q', ''))
    ap = plain(rec.get('s', '')) + ' ' + plain(rec.get('a', ''))
    flags = list(dict.fromkeys(extra + collect_flags(rec, exam, out_dir)))
    # A question that needs a figure/table the source lost and has nothing to show as an answer is unusable.
    if ('missing_figure' in flags or 'truncated' in flags) and 'no_solution' in flags and not rec.get('o') \
            and not rec.get('k'):
        return 'drop', 'unusable_missing_data'
    if 'empty_stem' in flags:
        return 'drop', 'empty_stem'
    rec['kind'] = detect_kind(rec, exam, qp, ap)
    rec['isMcq'] = rec['t'] in ('mcq', 'mcqm') and len(rec.get('o') or []) >= 2
    ks = rec.pop('_ks', None)
    if rec.get('k') and ks:
        rec['keySource'] = ks
    if rec.get('m'):
        rec['marks'] = rec['m']
    blocking = [x for x in flags if x in TEST_BLOCKING]
    rec['testable'] = bool(rec.get('k')) and rec['t'] in ('mcq', 'mcqm', 'int') and not blocking and (
        rec['t'] == 'int' or rec['isMcq'])
    if flags:
        rec['flags'] = flags
    return 'ok', None

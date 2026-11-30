"""Answer-key extraction from a source solution. Explicit statements only; never guesses.

extract(expl)            -> 'B' / 'AC' / None   from sentences like "Hence, the correct option is (B)".
match_final(expl, opts)  -> 'B' / None          when the solution's last line ends with exactly one
                                                 option's full text ("So, the correct answer is 3.69 g.").
"""
import re

L = r'\(?([A-Da-d1-4])\)?'
LS = (r'\(?([A-Da-d1-4])\)?(?:\s*(?:,|and|&)\s*\(?([A-Da-d1-4])\)?)?(?:\s*(?:,|and|&)\s*\(?([A-Da-d1-4])\)?)?'
      r'(?:\s*(?:,|and|&)\s*\(?([A-Da-d1-4])\)?)?')
PATS = [
    r'correct (?:option|answer|choice)s? (?:is|are|will be)\s*:?\s*(?:option\s*)?' + LS + r'(?=[\s\.\,]*$|\s*\.(?!\d)|\s*\n)',
    r'options?\s+' + LS + r'\s+(?:is|are)\s+(?:the\s+)?correct',
    r'correct (?:option|answer)\s*:\s*(?:option\s*)?' + LS + r'\s*\.?\s*$',
    r'(?:the )?(?:correct )?answer is (?:option\s*)?' + LS + r'\s*\.?\s*$',
    r'corresponds to option\s*' + LS + r'\s*\.?\s*$',
    r'(?:correct )?answer is:?\s*option\s*' + L + r'\s*:',
    r'^(?:ans(?:wer)?\.?\s*:?\s*)?option\s*' + L + r'\s*\.?$',
    r'^ans(?:wer)?\.?\s*:?\s*\(([A-Da-d1-4])\)\s*\.?$',
]
PREV = r'(?:correct (?:answer|option)|the answer) is\s*:?\s*$'
# A statement is not a key when the same sentence negates it
# ("none of the options A, B and C are correct", "option (b) is not correct").
NEG = re.compile(r'\b(?:none|not|neither|nor|incorrect|wrong|false|cannot|can\'t|isn\'t|aren\'t)\b', re.I)


def norm(x):
    x = x.upper()
    return 'ABCD'['1234'.index(x)] if x in '1234' else x


def _negated(ln, m):
    start = max(ln.rfind('.', 0, m.start()), ln.rfind(';', 0, m.start()), -1) + 1
    before = ln[start:m.start()]
    after = ln[m.end():m.end() + 12]
    return bool(NEG.search(before)) or bool(re.match(r'\s*(?:is|are)?\s*not\b', after, re.I))


def _bare_digit(m):
    """'the correct answer is 3.69 g' / 'answer is 2' state a value, not option (2). Accept a digit only as
    '(2)' or 'option 2'."""
    txt = m.group(0)
    for d in re.findall(r'(?<![\w.])([1-4])(?!\w|\.\d)', txt) or []:
        if not re.search(r'\(\s*%s\s*\)|option' % d, txt, re.I):
            return True
    return False


def extract(expl):
    """Return sorted letter string like 'B' or 'AC' or None; only from explicit statements in the last part."""
    if not expl:
        return None
    lines = [l.strip() for l in expl.strip().split('\n') if l.strip()]
    tail = lines[-3:]
    hits = []
    for ln in tail:
        for p in PATS:
            for m in re.finditer(p, ln, re.I):
                if _negated(ln, m):
                    continue
                if _bare_digit(m):
                    continue
                g = [x for x in m.groups() if x]
                if g:
                    hits.append(''.join(sorted(set(norm(x) for x in g))))
    if len(lines) >= 2 and re.search(PREV, lines[-2], re.I):
        m = re.match(r'option\s*' + L + r'\s*(?::|\.|$)', lines[-1], re.I)
        if m:
            hits.append(norm(m.group(1)))
    hits = set(hits)
    if len(hits) == 1:
        return hits.pop()
    return None


def _n(s):
    return re.sub(r'[^a-z0-9]+', ' ', (s or '').lower()).strip()


def match_final(expl, opts):
    """Letter of the one option whose full text ends the solution's last line, else None.

    opts are plain-text options (math must be intact: callers pass only options whose HTML has
    no SVG/image, i.e. whose plain text is the whole option). Requires four distinct options of
    at least 2 alphanumerics, exactly one of which occurs in the last line, at its end."""
    if not expl or not opts or len(opts) < 2:
        return None
    no = [_n(o) for o in opts]
    if any(len(re.sub(' ', '', o)) < 2 for o in no) or len(set(no)) < len(no):
        return None
    lines = [l for l in expl.strip().split('\n') if l.strip()]
    if not lines:
        return None
    last = _n(lines[-1])
    hit = [i for i, o in enumerate(no) if re.search(r'(?:^| )' + re.escape(o) + r'(?: |$)', last)]
    if len(hit) != 1 or not last.endswith(no[hit[0]]):
        return None
    if NEG.search(' '.join(last[:len(last) - len(no[hit[0]])].split()[-3:])):
        return None
    return 'ABCDEFGH'[hit[0]]

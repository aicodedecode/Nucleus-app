import re
L=r'\(?([A-Da-d1-4])\)?'
LS=r'\(?([A-Da-d1-4])\)?(?:\s*(?:,|and|&)\s*\(?([A-Da-d1-4])\)?)?(?:\s*(?:,|and|&)\s*\(?([A-Da-d1-4])\)?)?(?:\s*(?:,|and|&)\s*\(?([A-Da-d1-4])\)?)?'
PATS=[
 r'correct (?:option|answer|choice)s? (?:is|are|will be)\s*:?\s*(?:option\s*)?'+LS+r'(?=[\s\.\,]*$|\s*[\.\n])',
 r'options?\s+'+LS+r'\s+(?:is|are)\s+(?:the\s+)?correct',
 r'correct (?:option|answer)\s*:\s*(?:option\s*)?'+LS+r'\s*\.?\s*$',
 r'(?:the )?(?:correct )?answer is (?:option\s*)?'+LS+r'\s*\.?\s*$',
 r'corresponds to option\s*'+LS+r'\s*\.?\s*$',
 r'(?:correct )?answer is:?\s*option\s*'+L+r'\s*:',
 r'^(?:ans(?:wer)?\.?\s*:?\s*)?option\s*'+L+r'\s*\.?$',
 r'^ans(?:wer)?\.?\s*:?\s*\(([A-Da-d1-4])\)\s*\.?$',
]
PREV=r'(?:correct (?:answer|option)|the answer) is\s*:?\s*$'

def norm(x):
    x=x.upper()
    return 'ABCD'['1234'.index(x)] if x in '1234' else x
def extract(expl):
    """Return sorted letter string like 'B' or 'AC' or None; only from explicit statements in the last part."""
    if not expl: return None
    found=set()
    lines=[l.strip() for l in expl.strip().split('\n') if l.strip()]
    tail=lines[-3:]
    hits=[]
    for ln in tail:
        for p in PATS:
            for m in re.finditer(p,ln,re.I):
                g=[x for x in m.groups() if x]
                if g: hits.append(''.join(sorted(set(norm(x) for x in g))))
    if len(lines)>=2 and re.search(PREV,lines[-2],re.I):
        m=re.match(r'option\s*'+L+r'\s*(?::|\.|$)',lines[-1],re.I)
        if m: hits.append(norm(m.group(1)))
    hits=set(hits)
    if len(hits)==1: return hits.pop()
    return None

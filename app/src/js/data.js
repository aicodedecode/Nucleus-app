// data.js — read-only question content (static JSON produced by tools/build_data.py).
const BASE = 'data/';
let indexP = null;
const chunkCache = new Map();   // url -> Promise<array>
const poolCache = new Map();
let spriteP = null;

let VER = '';
async function getJSON(url, opts) {
  const r = await fetch(url, opts);
  if (!r.ok) throw new Error(`Could not load ${url} (${r.status})`);
  return r.json();
}

export function index() {
  if (!indexP) indexP = getJSON(BASE + 'index.json?t=' + Date.now(), { cache: 'no-store' })
    .then((ix) => { VER = ix.version || ''; return ix; })
    .catch((e) => { indexP = null; throw e; });
  return indexP;
}

export async function exam(id) {
  const ix = await index();
  return ix.exams.find((e) => e.id === id) || null;
}
export async function subject(examId, subjId) {
  const e = await exam(examId);
  return e ? e.subjects.find((s) => s.id === subjId) || null : null;
}
export async function chapter(examId, subjId, chId) {
  const s = await subject(examId, subjId);
  return s ? s.chapters.find((c) => c.id === chId) || null : null;
}

export const usesSprite = (examId) => examId === 'jee-main' || examId === 'jee-adv' || examId === 'cbse12';

/** MathJax glyph sprite: injected once into the document so <use href="#g.."> resolves. */
export function ensureSprite() {
  if (!spriteP) {
    spriteP = index().then(() => fetch(BASE + 'mjx.svg?v=' + VER))
      .then((r) => { if (!r.ok) throw new Error('sprite'); return r.text(); })
      .then((txt) => {
        const holder = document.createElement('div');
        holder.id = 'mjx-sprite';
        holder.setAttribute('aria-hidden', 'true');
        holder.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden';
        holder.innerHTML = txt;
        document.body.appendChild(holder);
      })
      .catch((e) => { spriteP = null; throw e; });
  }
  return spriteP;
}

export function chunk(examId, subjId, chId, n) {
  const url = `${BASE}q/${examId}/${subjId}/${chId}.${n}.json`;
  if (!chunkCache.has(url)) {
    const p = index().then(() => getJSON(url + '?v=' + VER)).catch((e) => { chunkCache.delete(url); throw e; });
    chunkCache.set(url, p);
  }
  return chunkCache.get(url);
}

/** All questions of a chapter, in display order, each annotated with its chunk number. */
export async function chapterQuestions(examId, subjId, chId) {
  const ch = await chapter(examId, subjId, chId);
  if (!ch) throw new Error('Chapter not found');
  const tasks = [];
  if (usesSprite(examId)) tasks.push(ensureSprite());
  const parts = await Promise.all(
    Array.from({ length: ch.c }, (_, n) => chunk(examId, subjId, chId, n).then((qs) => qs.map((q) => ((q._n = n), q))))
  );
  await Promise.all(tasks);
  return parts.flat();
}

/** Test pool rows: [id, subjIdx, chapIdx, year, type, chunk, marks]. */
export function pool(examId) {
  if (!poolCache.has(examId)) {
    const p = index().then(() => getJSON(`${BASE}pool/${examId}.json?v=${VER}`)).catch((e) => { poolCache.delete(examId); throw e; });
    poolCache.set(examId, p);
  }
  return poolCache.get(examId);
}

/** Fetch specific questions by reference {e,s,c,n,id}. */
export async function questionsByRef(refs, onProgress) {
  const byChunk = new Map();
  for (const r of refs) {
    const k = `${r.e}|${r.s}|${r.c}|${r.n}`;
    if (!byChunk.has(k)) byChunk.set(k, r);
  }
  let done = 0;
  const total = byChunk.size;
  const found = new Map();
  if (refs.some((r) => usesSprite(r.e))) await ensureSprite();
  const keys = [...byChunk.keys()];
  // limited concurrency keeps mobile networks responsive
  const CONC = 6;
  let i = 0;
  async function worker() {
    while (i < keys.length) {
      const r = byChunk.get(keys[i++]);
      const qs = await chunk(r.e, r.s, r.c, r.n);
      for (const q of qs) found.set(`${r.e}|${r.s}|${r.c}|${q.id}`, q);
      done++;
      if (onProgress) onProgress(done, total);
    }
  }
  await Promise.all(Array.from({ length: Math.min(CONC, keys.length) }, worker));
  return refs.map((r) => found.get(`${r.e}|${r.s}|${r.c}|${r.id}`) || null);
}

/** Text used for search: tags and math removed. */
export function plainText(html) {
  return (html || '')
    .replace(/<svg[\s\S]*?<\/svg>/g, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/\s+/g, ' ')
    .trim();
}

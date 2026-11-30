// charts.js — small hand-drawn SVG charts. Each returns markup (raw) styled by CSS classes in app.css.
// No library, no network. Charts scale with their container (viewBox + width:100%).
import { raw, esc, num } from './ui.js';

const f1 = (n) => (Math.round(n * 10) / 10).toString();
/** viewBox width that keeps axis text near 11px on phones and desktops alike. */
export function chartW(half = false) {
  const w = innerWidth;
  if (w < 600) return 340;
  const content = w >= 960 ? Math.min(w - 248 - 80, 1040) - 40 : w - 72;
  return Math.round(half && w >= 900 ? content / 2 - 40 : content);
}

/** Donut. segs: [{v, cls, label}] ; center: {big, small}. */
export function donut(segs, { size = 132, thick = 16, center = null, label = 'Breakdown' } = {}) {
  const r = (size - thick) / 2;
  const c = 2 * Math.PI * r;
  const total = segs.reduce((a, s) => a + Math.max(0, s.v), 0);
  let off = 0;
  let arcs = '';
  if (total > 0) {
    for (const s of segs) {
      if (s.v <= 0) continue;
      const len = (c * s.v) / total;
      const gap = segs.filter((x) => x.v > 0).length > 1 ? Math.min(2, len / 3) : 0;
      arcs += `<circle cx="${size / 2}" cy="${size / 2}" r="${f1(r)}" class="dn ${s.cls}" stroke-width="${thick}" stroke-dasharray="${f1(Math.max(0, len - gap))} ${f1(c)}" stroke-dashoffset="${f1(-off)}" transform="rotate(-90 ${size / 2} ${size / 2})" data-tip="${esc(s.label)}: ${num(s.v)}"></circle>`;
      off += len;
    }
  }
  const mid = center
    ? `<text x="50%" y="${size / 2 - 2}" text-anchor="middle" class="dn-big">${esc(center.big)}</text><text x="50%" y="${size / 2 + 16}" text-anchor="middle" class="dn-small">${esc(center.small || '')}</text>`
    : '';
  const aria = segs.map((s) => `${s.label} ${s.v}`).join(', ');
  return raw(`<svg class="donut draw" viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" role="img" aria-label="${esc(label)}: ${esc(aria)}"><circle cx="${size / 2}" cy="${size / 2}" r="${f1(r)}" class="dn-bg" stroke-width="${thick}"/>${arcs}${mid}</svg>`);
}

/** Progress ring (0..1). */
export function ring(frac, { size = 96, thick = 9, big = '', small = '', cls = '', label = '' } = {}) {
  const r = (size - thick) / 2, c = 2 * Math.PI * r;
  const f = Math.max(0, Math.min(1, frac || 0));
  return raw(`<svg class="ringc draw ${cls}" viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" role="img" aria-label="${esc(label || big)}">
    <circle cx="${size / 2}" cy="${size / 2}" r="${f1(r)}" class="rg-bg" stroke-width="${thick}"/>
    ${f > 0 ? `<circle cx="${size / 2}" cy="${size / 2}" r="${f1(r)}" class="rg-fg" stroke-width="${thick}" stroke-dasharray="${f1(c * f)} ${f1(c)}" style="--len:${f1(c * f)}" transform="rotate(-90 ${size / 2} ${size / 2})"/>` : ''}
    <text x="50%" y="${small ? size / 2 + 1 : size / 2 + 6}" text-anchor="middle" class="rg-big">${esc(big)}</text>
    ${small ? `<text x="50%" y="${size / 2 + 17}" text-anchor="middle" class="rg-small">${esc(small)}</text>` : ''}
  </svg>`);
}

/** Line chart on a 0..100 scale. series: [{pts:[number|null], cls, label}], xLabels: [string]. */
export function lineChart(series, { W = chartW(), H = 220, xLabels = [], yTicks = [0, 25, 50, 75, 100], yMax = 100, suffix = '%', label = 'Trend', tipPrefix = '' } = {}) {
  const L = 42, R = 12, T = 12, B = 26;
  const n = Math.max(...series.map((s) => s.pts.length), 1);
  const x = (i) => (n === 1 ? (L + W - R) / 2 : L + ((W - L - R) * i) / (n - 1));
  const y = (v) => T + (H - T - B) * (1 - Math.max(0, Math.min(yMax, v)) / yMax);
  let g = '';
  for (const v of yTicks) g += `<line x1="${L}" x2="${W - R}" y1="${f1(y(v))}" y2="${f1(y(v))}" class="gl"/><text x="${L - 8}" y="${f1(y(v) + 4)}" text-anchor="end" class="ax">${v}${suffix}</text>`;
  let body = '';
  for (const s of series) {
    const pts = s.pts.map((v, i) => (v == null ? null : [x(i), y(v)]));
    const d = pts.reduce((acc, p, i) => (p ? acc + `${acc && pts[i - 1] ? 'L' : 'M'}${f1(p[0])},${f1(p[1])}` : acc), '');
    if (s.area && pts.filter(Boolean).length > 1) {
      const first = pts.find(Boolean), last = [...pts].reverse().find(Boolean);
      body += `<path d="${d}L${f1(last[0])},${f1(y(0))}L${f1(first[0])},${f1(y(0))}Z" class="area ${s.cls}"/>`;
    }
    body += `<path d="${d}" class="ln ${s.cls}"/>`;
    pts.forEach((p, i) => {
      if (!p) return;
      const tip = `${s.label}${xLabels[i] ? ' · ' + (tipPrefix || '') + xLabels[i] : ''}: ${Math.round(s.pts[i])}${suffix}`;
      body += `<circle cx="${f1(p[0])}" cy="${f1(p[1])}" r="3.5" class="pt ${s.cls}"/><circle cx="${f1(p[0])}" cy="${f1(p[1])}" r="12" class="hit" tabindex="0" role="img" aria-label="${esc(tip)}" data-tip="${esc(tip)}"/>`;
    });
  }
  const step = Math.ceil(n / 8);
  const xl = xLabels.map((t, i) => (i % step === 0 || i === n - 1 ? `<text x="${f1(x(i))}" y="${H - 6}" text-anchor="middle" class="ax">${esc(t)}</text>` : '')).join('');
  return raw(`<svg class="chart fluid draw line" viewBox="0 0 ${W} ${H}" role="group" aria-label="${esc(label)}">${g}${body}${xl}</svg>`);
}

/** Horizontal bars (HTML, so labels wrap). rows: [{label, sub, v (0..100) | null, cls, href}] */
export function hbars(rows, { empty = 'No data yet' } = {}) {
  if (!rows.length) return raw(`<p class="muted small">${esc(empty)}</p>`);
  return raw(`<ul class="hbars draw" role="list">${rows.map((r) => {
    const v = r.v == null ? null : Math.max(0, Math.min(100, r.v));
    const inner = `<span class="hb-top"><span class="hb-l">${esc(r.label)}</span><span class="hb-v">${v == null ? '—' : Math.round(v) + '%'}</span></span>
      <span class="hb-track" aria-hidden="true"><span class="hb-fill ${r.cls || ''}" style="--w:${v == null ? 0 : (v / 100).toFixed(3)}"></span></span>
      ${r.sub ? `<span class="hb-sub">${esc(r.sub)}</span>` : ''}`;
    return `<li>${r.href ? `<a class="hb" href="${esc(r.href)}">${inner}</a>` : `<div class="hb">${inner}</div>`}</li>`;
  }).join('')}</ul>`);
}

/** Vertical bar chart. bars: [{v, label, cls, title}] */
export function vbars(bars, { W = chartW(), H = 180, label = 'Chart', unit = '' } = {}) {
  const L = 30, R = 8, T = 12, B = 24;
  const n = bars.length || 1;
  const max = Math.max(1, ...bars.map((b) => b.v));
  const nice = niceMax(max);
  const bw = (W - L - R) / n;
  const y = (v) => T + (H - T - B) * (1 - v / nice);
  let g = '';
  for (const v of Number.isInteger(nice / 2) ? [0, nice / 2, nice] : [0, nice]) g += `<line x1="${L}" x2="${W - R}" y1="${f1(y(v))}" y2="${f1(y(v))}" class="gl"/><text x="${L - 6}" y="${f1(y(v) + 4)}" text-anchor="end" class="ax">${fmtTick(v)}</text>`;
  let s = '';
  bars.forEach((b, i) => {
    const h = b.v ? Math.max(2, y(0) - y(b.v)) : 0;
    const x = L + i * bw + bw * 0.18;
    s += `<rect x="${f1(x)}" y="${f1(y(0) - h)}" width="${f1(Math.max(1, bw * 0.64))}" height="${f1(h)}" rx="3" class="vb ${b.cls || ''}" data-tip="${esc(b.title || b.label)}: ${num(b.v)}${unit}"></rect>`;
    if (n <= 24) s += `<rect x="${f1(L + i * bw)}" y="${T}" width="${f1(bw)}" height="${f1(y(0) - T)}" class="hit" tabindex="0" role="img" aria-label="${esc(b.title || b.label)}: ${num(b.v)}${unit}" data-tip="${esc(b.title || b.label)}: ${num(b.v)}${unit}"/>`;
    const step = Math.ceil(n / 10);
    if (b.label && (i % step === 0 || i === n - 1)) s += `<text x="${f1(L + i * bw + bw / 2)}" y="${H - 6}" text-anchor="middle" class="ax">${esc(b.label)}</text>`;
  });
  return raw(`<svg class="chart fluid draw bars" viewBox="0 0 ${W} ${H}" role="group" aria-label="${esc(label)}">${g}${s}</svg>`);
}
function niceMax(m) {
  if (m <= 5) return 5;
  const p = Math.pow(10, Math.floor(Math.log10(m)));
  for (const k of [1, 2, 2.5, 5, 10]) if (k * p >= m) return k * p;
  return 10 * p;
}
function fmtTick(v) { return v >= 1000 ? (v / 1000).toFixed(v % 1000 ? 1 : 0) + 'k' : Number.isInteger(v) ? String(v) : v.toFixed(1); }

/** Calendar heatmap: weeks x 7 days ending today. days: {'YYYY-MM-DD': n}. keyOf: date -> key */
export function heatmap(days, keyOf, { weeks = 18, label = 'Questions answered per day' } = {}) {
  const cell = 14, gap = 3, top = 16, left = 22;
  const end = new Date();
  end.setHours(12, 0, 0, 0);
  const start = new Date(end);
  start.setDate(start.getDate() - (weeks * 7 - 1));
  // align start back to a Monday so each column is one week
  while ((start.getDay() + 6) % 7 !== 0) start.setDate(start.getDate() - 1);
  const vals = [];
  const d = new Date(start);
  while (d <= end) { vals.push({ k: keyOf(d), v: days[keyOf(d)] || 0, date: new Date(d) }); d.setDate(d.getDate() + 1); }
  const max = Math.max(1, ...vals.map((x) => x.v));
  const lvl = (v) => (v === 0 ? 0 : v >= max * 0.75 ? 4 : v >= max * 0.5 ? 3 : v >= max * 0.25 ? 2 : 1);
  const cols = Math.ceil(vals.length / 7);
  const W = left + cols * (cell + gap), H = top + 7 * (cell + gap);
  let s = '';
  let lastMonth = -1, lastCol = -9;
  vals.forEach((x, i) => {
    const col = Math.floor(i / 7), row = i % 7;
    const cx = left + col * (cell + gap), cy = top + row * (cell + gap);
    s += `<rect x="${cx}" y="${cy}" width="${cell}" height="${cell}" rx="3" class="hm l${lvl(x.v)}" data-tip="${x.date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}: ${x.v} answered"></rect>`;
    if (row === 0 && x.date.getMonth() !== lastMonth) {
      lastMonth = x.date.getMonth();
      if (col < cols - 1 && col - lastCol >= 3 && (lastCol = col) >= 0) s += `<text x="${cx}" y="${top - 5}" class="ax">${x.date.toLocaleDateString('en-IN', { month: 'short' })}</text>`;
    }
  });
  ['M', '', 'W', '', 'F', '', ''].forEach((t, r) => { if (t) s += `<text x="0" y="${top + r * (cell + gap) + cell - 3}" class="ax">${t}</text>`; });
  const total = vals.reduce((a, b) => a + b.v, 0);
  const active = vals.filter((v) => v.v > 0).length;
  return {
    svg: raw(`<div class="hm-wrap scroll-x" tabindex="0" role="region" aria-label="Questions per day, scrolls sideways"><svg class="chart heat" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${esc(label)}: ${total} in ${weeks} weeks">${s}</svg></div>`),
    total, active,
  };
}

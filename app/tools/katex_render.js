// Reads a JSON array of TeX strings on stdin, writes [{html, ok}] to stdout.
// Each input item is {tex, display}.
const katex = require('../vendor/katex/dist/katex.js');
global.katex = katex;
require('../vendor/katex/dist/contrib/mhchem.js');
let buf = '';
process.stdin.on('data', d => (buf += d));
process.stdin.on('end', () => {
  const items = JSON.parse(buf);
  const out = items.map(({ tex, display }) => {
    // source quirk: a superscript directly after a thin space (\,^\circ) is invalid TeX
    tex = tex.replace(/\\,\s*\^/g, '\\,{}^');
    try {
      const html = katex.renderToString(tex, {
        displayMode: !!display,
        throwOnError: true,
        output: 'html',
        strict: 'ignore',
        trust: false,
      });
      return { ok: true, html };
    } catch (e) {
      return { ok: false, err: String(e.message || e).slice(0, 160) };
    }
  });
  process.stdout.write(JSON.stringify(out));
});

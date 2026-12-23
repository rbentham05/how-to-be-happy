// Checks that js/model.js reproduces the previous site's model exactly, for thousands of random inputs.
import fs from 'node:fs';
import * as M from '../js/model.js';
const html = fs.readFileSync(process.argv[2], 'utf8');
const cut = (from, to) => html.slice(html.indexOf(from), html.indexOf(to, html.indexOf(from)));
const oldSrc = cut('const SD = 1.812', 'const NAMES') + cut('const strain', 'const KID = {');
const S = { w: {} };
const oldContrib = new Function('S', oldSrc + '; return {contrib, P};')(S);
const rnd = (lo, hi) => lo + Math.random() * (hi - lo);
const pick = a => a[Math.floor(Math.random() * a.length)];
let maxd = 0, n = 0;
for (let i = 0; i < 20000; i++) {
  const y = { unemp: Math.random() < 0.15, partner: pick(['single','dating','together','married','separated','widowed']),
    bf: rnd(1,10), stress: rnd(1,10), cash: rnd(0,50000), invest: rnd(0,200000), buytime: rnd(1,10),
    anx: rnd(1,10), sad: rnd(1,10), interf: rnd(1,10), health: pick(['none','mild','moderate','severe']),
    want: rnd(20,70), kids: pick(Object.keys(M.KID_YEARS)) };
  const j = { pay: rnd(0, 600000), hours: rnd(10, 100), commute: rnd(0, 120) };
  for (const k of ['tired','worry','family','cowork','secure','boss','wfh','growth','promo','control','flex','safety']) j[k] = rnd(1,10);
  const w = Object.fromEntries(M.WKEYS.map(k => [k, Math.round(rnd(0,10))]));
  S.w = w;
  const cash = Math.random() < 0.5 ? null : rnd(-20000, 200000);
  const kv = M.kidValue(y.kids);
  const o = oldContrib.contrib(y, j, null, kv, cash);
  const nw = M.scoreYear(y, j, w, { cash });
  const d = Math.abs(o.score - nw.score);
  for (const k in o.c) maxd = Math.max(maxd, Math.abs(o.c[k] - nw.c[k]));
  maxd = Math.max(maxd, d); n++;
}
console.log(`compared ${n} random cases; max abs difference = ${maxd.toExponential(2)}`);
if (maxd > 1e-12) process.exit(1);

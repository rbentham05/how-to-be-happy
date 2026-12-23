// Run: node tests/model.test.mjs
// Recomputes every constant from the numbers printed in the studies and checks the model's behaviour.
import assert from 'node:assert/strict';
import * as M from '../js/model.js';
import { DEFAULT_YOU, PARAMS, REFS } from '../js/data.js';

let passed = 0;
const near = (a, b, tol, msg) => { assert.ok(Math.abs(a - b) <= tol, `${msg}: got ${a}, expected ${b}`); passed++; };
const ok = (c, msg) => { assert.ok(c, msg); passed++; };

// ---- baseline: Clark et al. 2008, Table 1 (men + women, ages 16–60) ----
const men = [337, 271, 690, 1432, 2020, 6874, 6927, 14290, 20206, 7929, 4682];
const women = [347, 257, 664, 1473, 2097, 7494, 6567, 13357, 19694, 8423, 5074];
M.SOEP_DIST.forEach((v, i) => { assert.equal(v, men[i] + women[i]); passed++; });
const N = M.SOEP_DIST.reduce((a, b) => a + b, 0);
assert.equal(N, 131105); passed++;
const mean = M.SOEP_DIST.reduce((a, v, i) => a + i * v, 0) / N;
const sd = Math.sqrt(M.SOEP_DIST.reduce((a, v, i) => a + v * (i - mean) ** 2, 0) / N);
near(mean, M.BASE, 0.005, 'SOEP mean');
near(sd, M.SD, 0.0005, 'SOEP SD');

// ---- each parameter from its source ----
const SD = 1.812, P = M.P;
const checks = [
  ['pay, Stutzer & Frey 2006 Table 1', P.inc, 0.323],
  ['unemployed, Stutzer & Frey 2006 p.7', P.unemp, -1.01],
  ['married, Stutzer & Frey 2006 p.7', P.married, 0.30],
  ['partner, Stutzer & Frey 2006 Table 1', P.couple, 0.20],
  ['separated, Clark et al. 2008 Table 3', P.separated, -(0.423 + 0.342) / 2],
  ['widowed, Clark et al. 2008 Table 3', P.widowed, -0.251],
  ['money worries, Ruberton et al. 2016 Table 2', P.fin, 0.71 / 4.44 * SD],
  ['cash, Ruberton et al. 2016 pp.9–10', P.cushion, 2 / Math.log(1000) / 4.44 * SD],
  ['investments, Ruberton et al. 2016 Table 2', P.invest, 0.29 / Math.log(10) / 4.44 * SD],
  ['mental health, Clark et al. 2017 Table 2 + App. A', P.mental, -0.21 / 0.42 * SD],
  ['tired, De Neve & Ward 2017 Table 9', P.tired, -0.210 * SD],
  ['worry, De Neve & Ward Table 9', P.worry, -0.107 * SD],
  ['family, De Neve & Ward Table 9', P.family, -0.150 * SD],
  ['coworkers, De Neve & Ward Table 9', P.cowork, 0.107 * SD],
  ['security, De Neve & Ward Table 9', P.secure, 0.103 * SD],
  ['variety+learning, De Neve & Ward Table 9', P.growth, (0.079 + 0.047) * SD],
  ['promotion, De Neve & Ward Table 9', P.promo, 0.107 * SD],
  ['control, De Neve & Ward Table 9', P.control, (0.046 + 0.085) * SD],
  ['flex start/finish, De Neve & Ward Table 9', P.flex, -0.040 * SD],
  ['physical risk, De Neve & Ward Table 9', P.safety, -0.155 * SD],
  ['last-minute schedules, Mas & Pallais (20% WTP)', P.boss, -0.323 * Math.log(1 / 0.8)],
  ['work from home, Mas & Pallais (8% WTP)', P.wfh, 0.323 * Math.log(1 / 0.92)],
  ['commute, Lindqvist et al. 2020 §5.3', P.commute, -(0.037 * SD) / 32.5],
  ['buying time, Whillans et al. 2017', P.buytime, 0.24 * SD],
  ['health mild, Wooden et al. Tables 4–5', P.health.mild, -(0.055 + 0.028) / 2],
  ['health moderate', P.health.moderate, -(0.131 + 0.144) / 2],
  ['health severe', P.health.severe, -(0.412 + 0.407) / 2],
  ['overwork 50+, Wooden et al.', P.overBand[0][1], -(0.226 + 0.186) / 2],
  ['overwork 41–49', P.overBand[1][1], -(0.137 + 0.188) / 2],
  ['overwork 35–40', P.overBand[2][1], -(0.070 + 0.193) / 2],
  ['waking hours, BLS 2025 sleep 9.04', P.wake, 7 * (24 - 9.04)],
];
// the model stores the separated average rounded to −0.382 (exact −0.3825), so allow 0.0005
for (const [msg, got, want] of checks) near(got, want, msg.startsWith('separated') ? 6e-4 : 1e-12, msg);
near(M.kidCurve(0), 0.32, 0, 'first child, birth year (Myrskylä & Margolis Table 2)');
near(M.kidCurve(-1), 0.30, 0, 'first child, year before');

// ---- worked example: default profile = 7.1 ----
const W5 = Object.fromEntries(M.WKEYS.map(k => [k, 5]));
const ex = M.scoreYear(DEFAULT_YOU, DEFAULT_YOU, W5);
near(ex.score, 7.06, 0.005, 'default example score');
near(ex.c.tired, -0.30, 0.005, 'example: tired');
near(ex.c.hours, -0.21, 0.005, 'example: hours over wanted');

// ---- weights: linear, 0 removes, 10 doubles; floor unaffected ----
for (const k of M.WKEYS) {
  const r0 = M.scoreYear(DEFAULT_YOU, DEFAULT_YOU, { ...W5, [k]: 0 });
  const r10 = M.scoreYear(DEFAULT_YOU, DEFAULT_YOU, { ...W5, [k]: 10 });
  near(r0.c[k], 0, 1e-12, `weight 0 removes ${k}`);
  near(r10.c[k], 2 * ex.c[k], 1e-12, `weight 10 doubles ${k}`);
  for (const f of M.FLOOR_KEYS) near(r10.c[f], ex.c[f], 1e-12, `weight on ${k} leaves floor ${f}`);
  near(r10.raw - ex.raw, ex.c[k], 1e-12, `score linear in ${k}`);
}
// ---- no factor counted twice: every contribution key is unique and is either floor or weighted ----
const keys = Object.keys(ex.c);
ok(new Set(keys).size === keys.length, 'unique contribution keys');
ok(keys.every(k => M.FLOOR_KEYS.includes(k) || M.WKEYS.includes(k)), 'each key is floor or weighted, not both');
ok(M.FLOOR_KEYS.every(k => !M.WKEYS.includes(k)), 'floor and weighted sets disjoint');

// ---- boundaries ----
const worst = { ...DEFAULT_YOU, unemp: true, partner: 'separated', stress: 10, anx: 10, sad: 10, interf: 10, health: 'severe', buytime: 1 };
const best = { ...DEFAULT_YOU, partner: 'married', bf: 10, stress: 1, anx: 1, sad: 1, interf: 1, hours: 40, want: 50, tired: 1, worry: 1, family: 1, cowork: 10, secure: 10, boss: 1, wfh: 10, growth: 10, promo: 10, control: 10, flex: 1, safety: 1, commute: 0, pay: 1e7, buytime: 10, invest: 1e7 };
const wMax = Object.fromEntries(M.WKEYS.map(k => [k, 10]));
for (const [y, w, label] of [[worst, W5, 'worst'], [best, wMax, 'best'], [{ ...DEFAULT_YOU, pay: '', hours: 'x', cash: -5 }, W5, 'bad inputs']]) {
  const r = M.scoreYear(y, y, w);
  ok(Number.isFinite(r.score) && r.score >= 0 && r.score <= 10, `${label} score in [0,10]: ${r.score}`);
}
ok(M.scoreYear(best, best, wMax).raw > 10, 'raw can exceed 10 before clamping (documented)');
near(M.scoreYear(worst, worst, W5).c.mental, P.mental, 1e-12, 'mental health capped at study value');

// ---- percentile, lifetime ----
near(M.percentile(0) * N, 0.5 * M.SOEP_DIST[0], 1e-9, 'percentile at 0');
near(M.percentile(10), 1 - 0.5 * M.SOEP_DIST[10] / N, 1e-12, 'percentile at 10');
near(M.lifetime([7, 7, 7], 0.9), 7, 1e-12, 'constant path lifetime = U');
near(M.lifetime([6, 8], 0.5), (6 + 0.5 * 8) / 1.5, 1e-12, 'two-year discounting');
near(M.weightShare(1, 5, 10), 0.5, 1e-12, 'beta 1 = equal weights');
near(M.adaptWeight(4), 0.35, 1e-12, 'adaptation after 4 years (Di Tella et al.)');

// ---- crossover is exact ----
const A = { ...DEFAULT_YOU, pay: 200000, hours: 80 }, B = { ...DEFAULT_YOU, pay: 120000, hours: 45 };
const sc = (y, j, w) => M.scoreYear(y, j, w);
const t = M.crossover(DEFAULT_YOU, A, DEFAULT_YOU, B, W5, 'income', sc);
if (t != null) near(sc(DEFAULT_YOU, A, { ...W5, income: t }).raw, sc(DEFAULT_YOU, B, { ...W5, income: t }).raw, 1e-9, 'crossover ties the scores');

// ---- every parameter row cites a known reference ----
for (const p of PARAMS) ok(!p.ref || REFS[p.ref], `reference exists for ${p.name}`);

console.log(`All ${passed} checks passed.`);

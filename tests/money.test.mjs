// Tax and city checks: node tests/money.test.mjs
// Expected values below were worked out by hand from the published 2026 brackets (see js/money.js for sources).
import * as T from '../js/money.js';

let n = 0, bad = 0;
const near = (got, want, tol, label) => { n++; if (!(Math.abs(got - want) <= tol)) { bad++; console.log(`FAIL ${label}: got ${got}, want ${want}`); } };
const ok = (cond, label) => { n++; if (!cond) { bad++; console.log('FAIL ' + label); } };
const line = (r, re) => (r.lines.find(([l]) => re.test(l)) || [0, NaN])[1];

// bracket helper
near(T.bracketTax(0, T.US.br), 0, 1e-9, 'zero income');
near(T.bracketTax(12400, T.US.br), 1240, 1e-6, 'top of 10% bracket');

// U.S. federal, $100,000: taxable 83,900 → 1,240 + 4,560 + 0.22 × 33,500 = 13,170
near(line(T.taxes(100000, 'hou'), /Federal/), 13170, 0.01, 'federal on $100k');
// FICA on $100k = 6,200 + 1,450
near(line(T.taxes(100000, 'hou'), /Social Security/), 7650, 0.01, 'FICA on $100k');
// Texas has no income tax: only two lines
ok(T.taxes(100000, 'hou').lines.length === 2, 'Texas: federal + FICA only');
// Social Security wage base and additional Medicare at $250k
near(line(T.taxes(250000, 'mia'), /Social Security/), 0.062 * 184500 + 0.0145 * 250000 + 0.009 * 50000, 0.01, 'FICA at $250k');

// New York City, $110,000 (worked example in the README)
const ny = T.taxes(110000, 'nyc');
near(line(ny, /Federal/), 15370, 0.01, 'NYC federal');
near(line(ny, /New York State/), 5449.75 + 0.047 * (0.059 * 102000 - 5449.75), 0.01, 'NY State with partial recapture');
near(line(ny, /New York City/), 3828.69, 0.01, 'NYC city tax');
near(ny.take, 110000 - 15370 - 8415 - 5476.46 - 3828.69, 0.05, 'NYC take-home');
// NY recapture: fully phased in → flat 5.9% of taxable income
near(T.nyTax(170000), 0.059 * 162000, 0.01, 'NY flat 5.9% once fully phased in');
// below the recapture threshold → plain brackets
near(T.nyTax(100000), T.bracketTax(92000, T.NY.br), 1e-6, 'NY no recapture under $107,650');
// 6.85% bracket fully phased → flat 6.85%
near(T.nyTax(400000), 0.0685 * 392000, 0.01, 'NY flat 6.85% at $400k');
// at the 6.85% bracket the recapture phases in on NYAGI over $215,400, so tax steps up (by law) but never by more than the phase-in
ok(T.nyTax(223401) - T.nyTax(223400) < 0.0095 * 215400 * (8001 / 50000) + 1, 'NY step at 6.85% bracket bounded by its phase-in');

// California, $100k: taxable 94,100
const caBr = T.bracketTax(94100, T.CA.br);
near(line(T.taxes(100000, 'sf'), /California/), caBr - 158, 0.01, 'California on $100k');
near(caBr, 114.56 + 314.02 + 628.16 + 998.22 + 1255.92 + 0.093 * (94100 - 75197), 0.05, 'California brackets by hand');

// Massachusetts, Illinois, D.C., Washington
near(line(T.taxes(100000, 'bos'), /Massachusetts/), 0.05 * 95600, 0.01, 'Massachusetts');
near(line(T.taxes(100000, 'chi'), /Illinois/), 0.0495 * 97075, 0.01, 'Illinois');
near(line(T.taxes(100000, 'dc'), /D\.C\./), 400 + 1800 + 1300 + 0.085 * (83900 - 60000), 0.01, 'D.C.');
near(line(T.taxes(100000, 'sea'), /WA Cares/), 580, 0.01, 'WA Cares');

// Calgary, C$90,000 (worked example)
const cal = T.taxes(90000, 'cal');
near(line(cal, /CPP/), 4230.45 + 416 + 1123.07, 0.01, 'CPP, CPP2 and EI at C$90k');
near(line(cal, /Federal/), 11251.59, 0.05, 'Canada federal at C$90k (Alberta)');
near(line(cal, /Alberta/), 5470.38, 0.05, 'Alberta at C$90k');
near(cal.take, 67508.51, 0.1, 'Calgary take-home at C$90k');
ok(cal.cur === 'CAD', 'Calgary in CAD');

// Ontario premium schedule
[[20000, 0], [25000, 300], [38500, 450], [48600, 600], [72600, 750], [200600, 900], [1e6, 900]].forEach(([x, v]) => near(T.ohp(x), v, 1e-6, `OHP ${x}`));
// Ontario surtax kicks in at higher incomes: tax rises faster than brackets alone
const tor = T.taxes(150000, 'tor');
ok(line(tor, /Ontario income/) > T.bracketTax(150000 - 711.03 - 416, T.ON.br) - 0.0505 * (12989 + 3519.42 + 1123.07), 'Ontario surtax applies at C$150k');
// B.C.
const van = T.taxes(90000, 'van');
near(line(van, /B\.C\./), T.bracketTax(88872.97, T.BC.br) - 0.056 * (13216 + 3519.42 + 1123.07), 0.05, 'B.C. at C$90k');
// federal BPA phase-out at very high income
const hi = T.taxes(400000, 'cal');
ok(line(hi, /Federal/) > 0, 'federal positive at C$400k');

// monotonic: more pay never means less take-home, every city
for (const k of T.CITY_KEYS) {
  let prev = -1, okM = true;
  for (let p = 0; p <= 600000; p += 2500) { const t = T.taxes(p, k).take; if (t < prev - 1e-6) okM = false; prev = t; }
  ok(okM, `${k}: take-home rises with pay`);
  ok(T.taxes(0, k).total === 0 || T.taxes(0, k).total < 1e-9, `${k}: zero pay, zero tax`);
  const r = T.taxes(150000, k).rate; ok(r > 0.15 && r < 0.45, `${k}: plausible average rate at 150k (${r.toFixed(3)})`);
}

// currency and price conversions
near(T.payForScore(100000, 'nyc'), 100000, 1e-9, 'U.S. pay unchanged by default');
near(T.payForScore(139800, 'cal'), 100000, 1e-6, 'Canadian pay at market rate');
near(T.payForScore(112600, 'nyc', true), 100000, 1e-6, 'NYC pay at U.S.-average prices');
near(T.payForScore(116670, 'tor', true), 100000, 1e-6, 'Canadian pay at PPP');
near(T.convertMarket(1398, 'cal', 'nyc'), 1000, 1e-9, 'CAD→USD');
near(T.convertMarket(1000, 'nyc', 'van'), 1398, 1e-9, 'USD→CAD');
ok(T.rentDefault('nyc') === 1486 && T.rentDefault('nyc', false) === 2971, 'rent default halves a 2-bedroom');
ok(T.otherDefault('nyc') === 1800 && T.otherDefault('cal') === 2100, 'other-cost defaults');
const mp = T.moneyPicture({ pay: 110000, city: 'nyc', take: null, rent: 1486, other: 1800 });
near(mp.left, ny.monthly - 3286, 1e-6, 'money picture left over');

console.log(`${n - bad}/${n} money checks passed`);
process.exit(bad ? 1 : 0);

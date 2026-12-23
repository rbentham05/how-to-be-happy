// How to Be Happy — taxes, city costs and purchasing power.
// Everything here is an ESTIMATE for a single person whose only income is wages, tax year 2026,
// using the standard deduction (U.S.) or basic personal credits (Canada). Sources are in CITY_SOURCES
// and on the Method page. Nothing here changes the life-satisfaction model unless the user turns on
// "adjust pay for local prices"; Canadian pay is converted to U.S. dollars so the pay term is comparable.

const INF = Infinity;
const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));
const num = v => (Number.isFinite(+v) ? +v : 0);

/** Tax on x from brackets [[upper, rate], …, [Infinity, rate]]. */
export function bracketTax(x, br) {
  let t = 0, lo = 0;
  for (const [hi, r] of br) {
    if (x <= lo) break;
    t += (Math.min(x, hi) - lo) * r;
    lo = hi;
  }
  return t;
}

// ---------- United States, 2026 ----------
// IRS Rev. Proc. 2025-32 (single filers)
export const US = {
  std: 16100,
  br: [[12400, 0.10], [50400, 0.12], [105700, 0.22], [201775, 0.24], [256225, 0.32], [640600, 0.35], [INF, 0.37]],
  ssRate: 0.062, ssBase: 184500, medRate: 0.0145, addMedRate: 0.009, addMedFrom: 200000,
};
// New York State (single): brackets, standard deduction, and the "benefit recapture" on NYAGI above $107,650
export const NY = {
  std: 8000,
  br: [[8500, 0.039], [11700, 0.044], [13900, 0.0515], [80650, 0.054], [215400, 0.059], [1077550, 0.0685], [5e6, 0.0965], [25e6, 0.103], [INF, 0.109]],
  recaptureFrom: 107650, window: 50000,
};
export const NYC = { br: [[12000, 0.03078], [25000, 0.03762], [50000, 0.03819], [INF, 0.03876]] };
export const CA = {
  std: 5900, exemptCredit: 158, mhsFrom: 1e6, mhsRate: 0.01,
  br: [[11456, 0.01], [27157, 0.02], [42861, 0.04], [59498, 0.06], [75197, 0.08], [384109, 0.093], [460927, 0.103], [768213, 0.113], [INF, 0.123]],
};
export const MA = { exempt: 4400, rate: 0.05, surFrom: 1107750, surRate: 0.04 };
export const IL = { exempt: 2925, rate: 0.0495 };
export const DC = { std: 16100, br: [[10000, 0.04], [40000, 0.06], [60000, 0.065], [250000, 0.085], [500000, 0.0925], [1e6, 0.0975], [INF, 0.1075]] };
export const WA = { cares: 0.0058 };

/** New York State tax with the recapture of the lower brackets' benefit for higher incomes. */
export function nyTax(agi) {
  const T = Math.max(0, agi - NY.std);
  const base = bracketTax(T, NY.br);
  if (agi <= NY.recaptureFrom) return base;
  const tops = NY.br.map(b => b[0]), rates = NY.br.map(b => b[1]);
  const k = tops.findIndex(t => T <= t);
  if (k < 4) return base;
  if (k === 4) { // 5.9% bracket: phase toward a flat 5.9% on all taxable income
    const f = clamp((agi - NY.recaptureFrom) / NY.window, 0, 1);
    return base + f * (rates[4] * T - base);
  }
  // higher brackets: lower income already taxed at the previous flat rate; phase toward this bracket's flat rate
  const before = rates[k - 1] * tops[k - 1] + rates[k] * (T - tops[k - 1]);
  const f = clamp((agi - tops[k - 1]) / NY.window, 0, 1);
  return before + f * (rates[k] * T - before);
}

function usTax(w, juris) {
  const lines = [];
  const fed = bracketTax(Math.max(0, w - US.std), US.br);
  lines.push(['Federal income tax', fed]);
  const ss = US.ssRate * Math.min(w, US.ssBase), med = US.medRate * w + US.addMedRate * Math.max(0, w - US.addMedFrom);
  lines.push(['Social Security and Medicare', ss + med]);
  if (juris === 'NY+NYC') {
    lines.push(['New York State income tax', nyTax(w)]);
    lines.push(['New York City income tax', bracketTax(Math.max(0, w - NY.std), NYC.br)]);
  } else if (juris === 'CA') {
    const T = Math.max(0, w - CA.std);
    lines.push(['California income tax', Math.max(0, bracketTax(T, CA.br) - CA.exemptCredit) + CA.mhsRate * Math.max(0, T - CA.mhsFrom)]);
  } else if (juris === 'MA') {
    const T = Math.max(0, w - MA.exempt);
    lines.push(['Massachusetts income tax', MA.rate * T + MA.surRate * Math.max(0, T - MA.surFrom)]);
  } else if (juris === 'IL') {
    lines.push(['Illinois income tax', IL.rate * Math.max(0, w - IL.exempt)]);
  } else if (juris === 'DC') {
    lines.push(['D.C. income tax', bracketTax(Math.max(0, w - DC.std), DC.br)]);
  } else if (juris === 'WA') {
    lines.push(['WA Cares (long-term care)', WA.cares * w]);
  }
  return lines;
}

// ---------- Canada, 2026 ----------
export const CAN = {
  br: [[58523, 0.14], [117045, 0.205], [181440, 0.26], [258482, 0.29], [INF, 0.33]],
  credit: 0.14, bpaMax: 16452, bpaMin: 14829, bpaFrom: 181440, bpaTo: 258482, cea: 1501,
  cppRate: 0.0595, cppBaseShare: 4.95 / 5.95, cppExempt: 3500, ympe: 74600,
  cpp2Rate: 0.04, yampe: 85000, eiRate: 0.0163, eiMax: 68900,
};
export const AB = { br: [[61200, 0.08], [154259, 0.10], [185111, 0.12], [246813, 0.13], [370220, 0.14], [INF, 0.15]], credit: 0.08, bpa: 22769 };
export const ON = { br: [[53891, 0.0505], [107785, 0.0915], [150000, 0.1116], [220000, 0.1216], [INF, 0.1316]], credit: 0.0505, bpa: 12989,
  sur1: [5818, 0.20], sur2: [7446, 0.36] };
export const BC = { br: [[50363, 0.056], [100728, 0.077], [115648, 0.105], [140430, 0.1229], [190405, 0.147], [265545, 0.168], [INF, 0.205]], credit: 0.056, bpa: 13216 };

/** Ontario Health Premium on taxable income. */
export function ohp(ti) {
  if (ti <= 20000) return 0;
  if (ti <= 36000) return Math.min(300, 0.06 * (ti - 20000));
  if (ti <= 48000) return Math.min(450, 300 + 0.06 * (ti - 36000));
  if (ti <= 72000) return Math.min(600, 450 + 0.25 * (ti - 48000));
  if (ti <= 200000) return Math.min(750, 600 + 0.25 * (ti - 72000));
  return Math.min(900, 750 + 0.25 * (ti - 200000));
}

function caTax(w, juris) {
  const C = CAN;
  const cpp = C.cppRate * clamp(w - C.cppExempt, 0, C.ympe - C.cppExempt);
  const cppBase = cpp * C.cppBaseShare, cppEnh = cpp - cppBase;
  const cpp2 = C.cpp2Rate * clamp(w - C.ympe, 0, C.yampe - C.ympe);
  const ei = C.eiRate * Math.min(w, C.eiMax);
  const ti = Math.max(0, w - cppEnh - cpp2); // enhanced CPP and CPP2 are deductions
  const bpa = C.bpaMax - (C.bpaMax - C.bpaMin) * clamp((ti - C.bpaFrom) / (C.bpaTo - C.bpaFrom), 0, 1);
  const fed = Math.max(0, bracketTax(ti, C.br) - C.credit * (bpa + cppBase + ei + Math.min(C.cea, w)));
  const lines = [['Federal income tax', fed]];
  const P = { AB, ON, BC }[juris];
  let prov = Math.max(0, bracketTax(ti, P.br) - P.credit * (P.bpa + cppBase + ei));
  if (juris === 'ON') prov += P.sur1[1] * Math.max(0, prov - P.sur1[0]) + P.sur2[1] * Math.max(0, prov - P.sur2[0]);
  lines.push([{ AB: 'Alberta income tax', ON: 'Ontario income tax and surtax', BC: 'B.C. income tax' }[juris], prov]);
  if (juris === 'ON') lines.push(['Ontario Health Premium', ohp(ti)]);
  lines.push(['CPP and EI', cpp + cpp2 + ei]);
  return lines;
}

// ---------- cities ----------
// rent2: typical rent for a 2-bedroom apartment, per month, local currency.
//   U.S.: HUD FY2027 Fair Market Rent (40th-percentile gross rent, including utilities, for recent movers).
//   Canada: Statistics Canada / CMHC Quarterly Rent Statistics, average asking rent, Q2 2026 (listings).
// rpp: BEA Regional Price Parity, all items, 2024 (U.S. average = 100). Not published for Canadian cities.
export const CITIES = {
  nyc: { name: 'New York City', country: 'US', cur: 'USD', juris: 'NY+NYC', rent2: 2971, rpp: 112.6 },
  sf: { name: 'San Francisco', country: 'US', cur: 'USD', juris: 'CA', rent2: 3697, rpp: 115.6 },
  la: { name: 'Los Angeles', country: 'US', cur: 'USD', juris: 'CA', rent2: 2964, rpp: 113.6 },
  bos: { name: 'Boston', country: 'US', cur: 'USD', juris: 'MA', rent2: 3008, rpp: 108.3 },
  chi: { name: 'Chicago', country: 'US', cur: 'USD', juris: 'IL', rent2: 2011, rpp: 103.6 },
  dc: { name: 'Washington, D.C.', country: 'US', cur: 'USD', juris: 'DC', rent2: 2438, rpp: 108.9 },
  mia: { name: 'Miami', country: 'US', cur: 'USD', juris: 'FL', rent2: 2564, rpp: 114.2 },
  hou: { name: 'Houston', country: 'US', cur: 'USD', juris: 'TX', rent2: 1497, rpp: 98.6 },
  dal: { name: 'Dallas', country: 'US', cur: 'USD', juris: 'TX', rent2: 1807, rpp: 103.1 },
  sea: { name: 'Seattle', country: 'US', cur: 'USD', juris: 'WA', rent2: 2549, rpp: 111.1 },
  cal: { name: 'Calgary', country: 'CA', cur: 'CAD', juris: 'AB', rent2: 1890, rpp: null },
  tor: { name: 'Toronto', country: 'CA', cur: 'CAD', juris: 'ON', rent2: 2650, rpp: null },
  van: { name: 'Vancouver', country: 'CA', cur: 'CAD', juris: 'BC', rent2: 3030, rpp: null },
};
export const CITY_KEYS = Object.keys(CITIES);

// OECD, 2025: CAD per USD. Market = annual average exchange rate; PPP = purchasing power parity for GDP.
export const FX = { market: 1.398, ppp: 1.1667 };
// Assumption (not data): non-housing spending of US$1,800 a month at U.S.-average prices; Canadian cities
// get the same basket converted at PPP (≈ C$2,100). Users should replace it with their own number.
export const OTHER_USD = 1800;

export const city = k => CITIES[k] || CITIES.nyc;
export const otherDefault = k => Math.round(OTHER_USD * (city(k).cur === 'CAD' ? FX.ppp : 1) / 50) * 50;
export const rentDefault = (k, share = true) => Math.round(city(k).rent2 / (share ? 2 : 1));

/** Estimated taxes and take-home pay for a year's wages in a city. */
export function taxes(pay, cityKey) {
  const w = Math.max(0, num(pay)), c = city(cityKey);
  const lines = c.country === 'US' ? usTax(w, c.juris) : caTax(w, c.juris);
  const total = lines.reduce((a, [, v]) => a + v, 0);
  return { lines, total, take: w - total, monthly: (w - total) / 12, rate: w > 0 ? total / w : 0, cur: c.cur };
}

/** Local currency → U.S. dollars at market rates (for cash and savings). */
export const toUSDMarket = (v, cityKey) => (city(cityKey).cur === 'CAD' ? v / FX.market : v);
/** Local currency → U.S. dollars at U.S.-average prices (purchasing power). */
export function toUSDReal(v, cityKey) {
  const c = city(cityKey);
  return c.cur === 'CAD' ? v / FX.ppp : v / (c.rpp / 100);
}
/** Convert an amount between two cities' currencies at market rates. */
export const convertMarket = (v, fromKey, toKey) => {
  const usd = toUSDMarket(v, fromKey);
  return city(toKey).cur === 'CAD' ? usd * FX.market : usd;
};

/**
 * Pay as the life-satisfaction model sees it, in U.S. dollars.
 * adjust = false (default): U.S. pay unchanged; Canadian pay converted at the market exchange rate.
 * adjust = true: pay restated in U.S.-average prices (÷ regional price parity, or PPP for Canada).
 */
export const payForScore = (pay, cityKey, adjust = false) => (adjust ? toUSDReal(num(pay), cityKey) : toUSDMarket(num(pay), cityKey));

/** A month's money picture in local currency. */
export function moneyPicture({ pay, city: ck, take, rent, other }) {
  const t = taxes(pay, ck);
  const takeM = take == null ? t.monthly : num(take);
  const left = takeM - num(rent) - num(other);
  return { ...t, takeM, rent: num(rent), other: num(other), left, takeReal: toUSDReal(takeM, ck), leftReal: toUSDReal(left, ck) };
}

export const money = (v, cur = 'USD', { sign = false } = {}) => {
  const s = (cur === 'CAD' ? 'C$' : '$') + Math.round(Math.abs(v)).toLocaleString('en-US');
  return v < 0 ? '−' + s : sign && v > 0 ? '+' + s : s;
};

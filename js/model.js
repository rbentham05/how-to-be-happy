// How to Be Happy — the life-satisfaction model.
// Pure functions only: no DOM, no storage. Runs in the browser and in Node (tests).
// Every constant below is documented, with its source, in js/data.js (PARAM_INFO)
// and on the site's Method page.

export const SD = 1.812;     // SD of life satisfaction, SOEP (calculated from Clark et al. 2008, Table 1)
export const BASE = 7.16;    // mean life satisfaction, SOEP (same source)

// Life-satisfaction distribution in the SOEP, ages 16–60 (Clark et al. 2008, Table 1; men + women).
export const SOEP_DIST = [684, 528, 1354, 2905, 4117, 14368, 13494, 27647, 39900, 16352, 9756];

export const P = {
  inc: 0.323, ref: 87460, unemp: -1.01, married: 0.30, couple: 0.20, bf: 2, separated: -0.382,
  widowed: -(0.257 + 0.245) / 2,
  cushion: 2 / Math.log(1000) / 4.44 * SD, fin: 0.71 / 4.44 * SD, finMean: 7.06,
  mental: -0.21 / 0.42 * SD,
  tired: -0.210 * SD, worry: -0.107 * SD, family: -0.150 * SD, cowork: 0.107 * SD, secure: 0.103 * SD,
  growth: (0.079 + 0.047) * SD, promo: 0.107 * SD, control: (0.046 + 0.085) * SD, safety: -0.155 * SD, flex: -0.040 * SD,
  invest: 0.29 / Math.LN10 / 4.44 * SD,
  health: { none: 0, mild: -(0.055 + 0.028) / 2, moderate: -(0.131 + 0.144) / 2, severe: -(0.412 + 0.407) / 2 },
  boss: -0.323 * Math.log(1 / 0.8), wfh: 0.323 * Math.log(1 / 0.92), commute: -0.037 * SD / 32.5,
  buytime: 0.24 * SD,
  overBand: [[50, -(0.226 + 0.186) / 2], [41, -(0.137 + 0.188) / 2], [35, -(0.070 + 0.193) / 2]],
  wake: 7 * (24 - 9.04),
};

// Keys that a person can weight (0–10, 5 = research average). The floor and health have no weight.
export const WKEYS = ['income', 'hours', 'tired', 'worry', 'family', 'cowork', 'secure', 'growth', 'promo',
  'control', 'flex', 'safety', 'boss', 'wfh', 'commute', 'buytime', 'invest', 'kids'];
export const FLOOR_KEYS = ['job', 'partner', 'cushion', 'mental', 'health'];

// First child: Myrskylä & Margolis 2014, Table 2 (German fixed effects), by years since birth.
export const kidCurve = d => d === -3 || d === -2 ? 0.08 : d === -1 ? 0.30 : d === 0 ? 0.32
  : d >= 1 && d <= 2 ? 0.05 : d >= 3 && d <= 4 ? 0.03 : d >= 5 && d <= 18 ? 0.02 : 0;
export const KID_YEARS = { none: null, exp: -1, born: 0, '1-2': 1, '3-4': 3, '5-9': 5, '10-18': 10, adult: 19 };
export const kidValue = status => KID_YEARS[status] == null ? 0 : kidCurve(KID_YEARS[status]);

// 1–10 answers map linearly to 0–1 (1 = none, 10 = the study's top group). Out-of-range values clamp.
export const r01 = r => (Math.min(10, Math.max(1, +r || 1)) - 1) / 9;
export const strain = y => (r01(y.anx) + r01(y.sad) + r01(y.interf)) / 3;
const num = v => (Number.isFinite(+v) ? +v : 0);
const COUPLED = ['married', 'together', 'dating'];

/**
 * One year's life satisfaction.
 *  y      person (life answers)          j  job answers (for "you", pass the person)
 *  w      weights {key: 0–10}
 *  opts.cash   cash after one year in this job (careers tab); null = not modelled (your-life score)
 *  opts.incomeEffect  override for the pay term before weighting (lifetime adaptation)
 * Returns {score (clamped 0–10), raw (unclamped), c: contributions in points}.
 */
export function scoreYear(y, j, w, opts = {}) {
  const { cash = null, incomeEffect = null } = opts;
  const pa = { married: P.married, together: P.couple, dating: P.couple, separated: P.separated, widowed: P.widowed }[y.partner] || 0;
  const coupled = COUPLED.includes(y.partner);
  const working = !y.unemp;
  const hours = num(j.hours), want = num(y.want);
  const c = {
    job: y.unemp ? P.unemp : 0,
    partner: coupled ? pa * (1 + (P.bf - 1) * r01(y.bf)) : pa,
    cushion: P.fin * ((10 - 8 * r01(y.stress)) - P.finMean)
      + (cash == null ? 0 : P.cushion * Math.log(Math.max(cash, 1) / Math.max(num(y.cash), 1))),
    mental: P.mental * strain(y),
    health: P.health[y.health] || 0,
  };
  const x = {
    income: incomeEffect ?? P.inc * Math.log(Math.max(num(j.pay), 1000) / P.ref),
    hours: working && hours > want ? ((P.overBand.find(([h]) => hours >= h) || [0, 0])[1]) : 0,
    tired: working ? P.tired * r01(j.tired) : 0,
    worry: working ? P.worry * r01(j.worry) : 0,
    family: working ? P.family * r01(j.family) : 0,
    cowork: working ? P.cowork * r01(j.cowork) : 0,
    secure: working ? P.secure * r01(j.secure) : 0,
    boss: working ? P.boss * r01(j.boss) : 0,
    wfh: working ? P.wfh * r01(j.wfh) : 0,
    commute: working ? P.commute * 2 * num(j.commute) : 0,
    growth: working ? P.growth * r01(j.growth) : 0,
    promo: working ? P.promo * r01(j.promo) : 0,
    control: working ? P.control * r01(j.control) : 0,
    flex: working ? P.flex * r01(j.flex) : 0,
    safety: working ? P.safety * r01(j.safety) : 0,
    invest: P.invest * Math.log(1 + Math.max(num(y.invest), 0)),
    buytime: P.buytime * r01(y.buytime),
    kids: kidValue(y.kids),
  };
  for (const k in x) c[k] = x[k] * num(w[k] ?? 5) / 5;
  const raw = BASE + Object.values(c).reduce((a, b) => a + b, 0);
  return { score: Math.min(10, Math.max(0, raw)), raw, c };
}

/** Floor checks shown to the user (descriptive only; they don't change the score). */
export const floorChecks = y => [
  ['A job', !y.unemp],
  ['Your people', COUPLED.includes(y.partner) || num(y.friends) >= 6],
  ['Cash for a surprise $500 bill', num(y.cash) >= 500],
  ['Mental health', strain(y) < 0.5],
];

/** Where a score would sit among SOEP respondents: share answering below its rounded value, plus half of those at it. */
export function percentile(score) {
  const n = SOEP_DIST.reduce((a, b) => a + b, 0);
  const k = Math.round(Math.min(10, Math.max(0, score)));
  let below = 0;
  for (let i = 0; i < k; i++) below += SOEP_DIST[i];
  return (below + 0.5 * SOEP_DIST[k]) / n;
}

/** Career score: adds one year of savings to the cash you hold now. */
export function careerScore(y, job, w, living) {
  const L = living || job;
  const save = num(job.take) - num(L.rent) - num(L.other);
  const r = scoreYear(y, job, w, { cash: num(y.cash) + 12 * save });
  return { ...r, save };
}

/** Free-time mood (separate measure, points out of 100 in a typical waking hour). */
export function moodScore(y, acts) {
  let m = 0;
  for (const a of acts) {
    const s = y.acts?.[a.key];
    if (s && s.on) m += (a.effect ?? 9.29 * r01(y.lift)) * num(s.h) / P.wake;
  }
  const wander = -8.79 * (r01(y.wander) - 0.469);
  return { activities: m, wander, total: m + wander };
}

/**
 * Lifetime (discounted) satisfaction: Σ βᵗ U(t) ÷ Σ βᵗ over a series of yearly scores, t = 0..T−1.
 */
export function lifetime(series, beta) {
  let num_ = 0, den = 0;
  series.forEach((u, t) => { const d = Math.pow(beta, t); num_ += d * u; den += d; });
  return den ? num_ / den : NaN;
}

/** Share of total discount weight carried by the first n of T years. */
export const weightShare = (beta, n, T) => {
  let a = 0, b = 0;
  for (let t = 0; t < T; t++) { const d = Math.pow(beta, t); b += d; if (t < n) a += d; }
  return a / b;
};

/**
 * Income adaptation (optional, off by default): Di Tella et al. 2010 find ~65% of a raise's effect
 * is gone within four years. Weight on a pay change k years after it happened: 1 → 0.35 linearly over 4 years.
 */
export const adaptWeight = k => (k <= 0 ? 1 : k >= 4 ? 0.35 : 1 - 0.65 * k / 4);

/** Weight (0–10) on `key` at which option A and option B tie, or null if no tie in range. Scores are linear in each weight. */
export function crossover(yA, jobA, yB, jobB, w, key, scorer) {
  const a0 = scorer(yA, jobA, { ...w, [key]: 0 }).raw, a10 = scorer(yA, jobA, { ...w, [key]: 10 }).raw;
  const b0 = scorer(yB, jobB, { ...w, [key]: 0 }).raw, b10 = scorer(yB, jobB, { ...w, [key]: 10 }).raw;
  const d0 = a0 - b0, d10 = a10 - b10;
  if (d0 === d10 || Math.sign(d0) === Math.sign(d10)) return null;
  return 10 * d0 / (d0 - d10); // weight at which A and B tie
}

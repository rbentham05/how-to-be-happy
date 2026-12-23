import * as M from './model.js';
import * as T from './money.js';
import { REFS, PARAMS, NAMES, WLABEL, JOBQ, CAREER_PRESETS, DEFAULT_YOU, ACTS, TOP_ACTS, PARTNER_OPTS, KID_OPTS, HEALTH_OPTS, MONEY_SOURCES } from './data.js';
import { histogram, waterfall, hbars, lines, weightStrip, tween, fmt, bloom, showTip, hideTip, DOMAINS, faceSVG } from './charts.js';

// ---------------- state ----------------
const KEY = 'how-to-be-happy-v1';
const clone = o => JSON.parse(JSON.stringify(o));
const COLORS = ['var(--s1)', 'var(--s2)', 'var(--s3)', 'var(--s4)'];
const HEX = ['#8b7fe0', '#1f9e89', '#d99a00', '#2f6fd0'];
const COUPLED = ['married', 'together', 'dating'];
const reduceMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

function defaults() {
  const you = clone(DEFAULT_YOU);
  you.acts = Object.fromEntries(ACTS.map(a => [a.key, { on: false, h: a.h }]));
  const careers = ['ib', 'st', 'tech'].map((k, i) => ({ ...clone(CAREER_PRESETS[k]), preset: k, color: i }));
  return {
    v: 2, step: 0, you, w: Object.fromEntries(M.WKEYS.map(k => [k, 5])), careers, adjust: false,
    wi: {}, wiLink: false, extraActs: [], ctab: 'year',
    life: { beta: 0.97, mode: 'class', adapt: false, horizon: 30,
      paths: [{ name: 'Banking, then tech', stages: [{ src: 0, years: 3 }, { src: 2, years: 27 }] },
              { name: 'Sales and trading', stages: [{ src: 1, years: 30 }] }] },
  };
}
function load() {
  const d = defaults();
  try {
    const s = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (!s || (s.v !== 1 && s.v !== 2)) return d;
    if (s.v === 1) { // earlier version: one set of living costs, typed-in take-home pay
      s.careers = (s.careers || []).map(c => ({ ...c, city: 'nyc', share: true, takeAuto: false, rentAuto: false, otherAuto: false,
        rent: s.sameCity && s.city ? s.city.rent : c.rent, other: s.sameCity && s.city ? s.city.other : c.other }));
      delete s.sameCity; delete s.city; s.v = 2;
    }
    s.you = Object.assign(d.you, s.you); s.you.acts = Object.assign(d.you.acts, s.you.acts || {});
    s.w = Object.assign(d.w, s.w);
    s.careers = s.careers?.length ? s.careers.map(c => Object.assign(clone(CAREER_PRESETS.custom), c)) : d.careers;
    s.life = Object.assign(d.life, s.life);
    return Object.assign(d, s);
  } catch { return d; }
}
let S = load();
let saveT;
const save = () => { clearTimeout(saveT); saveT = setTimeout(() => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* storage unavailable */ } }, 250); };

// ---------------- helpers ----------------
const $ = s => document.querySelector(s);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const list = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
const get = path => path.split('.').reduce((o, k) => o?.[k], S);
function set(path, val) {
  const ks = path.split('.'); let o = S;
  for (let i = 0; i < ks.length - 1; i++) o = o[ks[i]];
  o[ks[ks.length - 1]] = val; save();
}
const cur = j => T.city(j.city).cur;
const mny = (v, j, o) => T.money(v, j ? cur(j) : 'USD', o);
/** Effective monthly money inputs for a person or job, in local currency. */
function liv(j) {
  const tax = T.taxes(j.pay, j.city);
  return { tax, take: j.takeAuto ? tax.monthly : +j.take || 0, rent: j.rentAuto ? T.rentDefault(j.city, j.share) : +j.rent || 0, other: j.otherAuto ? T.otherDefault(j.city) : +j.other || 0 };
}
/** The job as the model sees it: pay in U.S. dollars (and, if chosen, at U.S.-average prices). */
const scoreJob = j => ({ ...j, pay: T.payForScore(j.pay, j.city, S.adjust) });
const yScore = (y = S.you, w = S.w) => { const z = scoreJob(y); return M.scoreYear(z, z, w); };
function cScore(job, w = S.w) {
  const L = liv(job), saveLocal = L.take - L.rent - L.other;
  const save = T.convertMarket(saveLocal, job.city, S.you.city);
  const r = M.scoreYear(S.you, scoreJob(job), w, { cash: (+S.you.cash || 0) + 12 * save });
  return { ...r, save: saveLocal, L };
}
const pctFill = inp => { const min = +inp.min, max = +inp.max; inp.style.setProperty('--p', ((+inp.value - min) / (max - min) * 100) + '%'); };
const info = t => `<button type="button" class="info" aria-label="More about this" data-tip="${esc(t)}">i</button>`;
const domainOf = k => (DOMAINS.find(([, ks]) => ks.includes(k)) || ['Other'])[0];

// form builders (data-p binds an input to a state path)
// how much a priority matters, in words (weights 0–10)
const wWord = v => (v = +v, v === 0 ? 'Not at all' : v <= 2 ? 'Barely' : v <= 4 ? 'A little' : v === 5 ? 'Average' : v <= 7 ? 'Quite a bit' : v <= 9 ? 'A lot' : 'Most');
// priorities phrased as things people want, so "matters a lot" reads naturally (same factors as WLABEL)
const PRIO = { income: 'Pay', hours: 'Not working more hours than you want', tired: 'Not being worn out after work', worry: 'Switching off from work',
  family: 'Time for your partner, family and friends', cowork: 'Supportive coworkers', secure: 'Job security', growth: 'Variety and learning',
  promo: 'Room to be promoted', control: 'Control over your work', flex: 'Setting your own hours', safety: 'Physical safety at work',
  boss: 'A predictable schedule', wfh: 'Working from home', commute: 'A short commute', buytime: 'Paying to save time (cleaners, delivery)',
  invest: 'Investments', kids: 'Children' };
const fmtFns = { score: v => `${v}`, hrs: v => `${v} hrs`, min: v => `${v} min`, w: v => `<b>${v}</b> ${wWord(v)}`, pct: v => `${v > 0 ? '+' : ''}${v}%`, dh: v => `${v > 0 ? '+' : ''}${v} hrs` };
function slider(p, label, lo, hi, { min = 1, max = 10, step = 1, f = 'score', tip = '', value } = {}) {
  const v = value ?? get(p);
  return `<div class="q"><div class="qh"><label for="${p}">${label}${tip ? ' ' + info(tip) : ''}</label><output class="val" id="o-${p}" data-f="${f}">${esc(fmtFns[f](v))}</output></div>
  <input type="range" id="${p}" data-p="${p}" data-f="${f}" min="${min}" max="${max}" step="${step}" value="${esc(v)}" aria-describedby="o-${p}">
  <div class="ends"><span>${lo}</span><span>${hi}</span></div></div>`;
}
const moneyIn = (p, label, { tip = '', curr = 'USD', note = '' } = {}) => `<div class="q"><label class="qlab" for="${p}">${label}${tip ? ' ' + info(tip) : ''}</label><div class="field"><span>${curr === 'CAD' ? 'C$' : '$'}</span><input type="number" inputmode="numeric" min="0" step="1000" id="${p}" data-p="${p}" value="${esc(get(p))}"></div>${note}</div>`;
const sel = (p, label, opts, tip = '') => `<div class="q"><label class="qlab" for="${p}">${label}${tip ? ' ' + info(tip) : ''}</label><select id="${p}" data-p="${p}" data-struct>${opts.map(([a, b]) => `<option value="${a}" ${a === get(p) ? 'selected' : ''}>${b}</option>`).join('')}</select></div>`;
const tog = (p, label, tip = '') => `<label class="tog"><input type="checkbox" id="${p}" data-p="${p}" data-struct ${get(p) ? 'checked' : ''}> <span>${label}</span>${tip ? info(tip) : ''}</label>`;
const CITY_OPTS = [['US', 'United States'], ['CA', 'Canada']].map(([c, l]) => [l, T.CITY_KEYS.filter(k => T.CITIES[k].country === c).map(k => [k, T.CITIES[k].name])]);
const citySel = (id, attr, val) => `<select id="${id}" ${attr}>${CITY_OPTS.map(([g, opts]) => `<optgroup label="${g}">${opts.map(([k, n]) => `<option value="${k}" ${k === val ? 'selected' : ''}>${n}</option>`).join('')}</optgroup>`).join('')}</select>`;

function readInput(t) {
  if (t.type === 'checkbox') return t.checked;
  if (t.type === 'range' || t.type === 'number') return t.value === '' ? 0 : +t.value;
  return t.value;
}

// ---------------- routing ----------------
const VIEWS = ['home', 'model', 'whatif', 'compare', 'method'];
const ALIAS = { careers: ['compare', 'year'], lifetime: ['compare', 'life'] };
let current = null;
function route() {
  let v = (location.hash.match(/^#\/(\w+)/) || [])[1];
  if (ALIAS[v]) { S.ctab = ALIAS[v][1]; v = ALIAS[v][0]; }
  const view = VIEWS.includes(v) ? v : 'home';
  if (view !== current) {
    VIEWS.forEach(k => { $('#v-' + k).hidden = k !== view; });
    document.querySelectorAll('.nav a').forEach(a => { const on = a.dataset.v === view; a.classList.toggle('on', on); on ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'); });
    current = view;
    window.scrollTo(0, 0);
    document.title = { home: 'How to Be Happy — an economic model of life satisfaction', model: 'Your model · How to Be Happy', whatif: 'What if? · How to Be Happy', compare: 'Compare · How to Be Happy', method: 'Method · How to Be Happy' }[view];
  }
  hideTip();
  render();
}
function render() {
  ({ home: renderHome, model: renderModel, whatif: renderWhatIf, compare: renderCompare, method: renderMethod })[current]();
}

// ---------------- home ----------------
let homeDone = false;
function renderHome() {
  const r = yScore(defaults().you, defaults().w);
  bloom($('#heroBloom'), r.c, { names: NAMES, score: r.score });
  $('#heroScore').textContent = r.score.toFixed(1);
  if (homeDone) return; homeDone = true;
  histogram($('#heroHist'), M.SOEP_DIST, { animate: true, height: 220 });
}

// ---------------- model ----------------
const STEPS = [
  { id: 'weights', title: 'Priorities' }, { id: 'work', title: 'Work' }, { id: 'money', title: 'Money' },
  { id: 'people', title: 'Relationships' }, { id: 'health', title: 'Health' }, { id: 'free', title: 'Free time' }];
const stepOf = id => STEPS.findIndex(s => s.id === id);
function stepHTML(id) {
  const y = S.you;
  if (id === 'work') {
    const core = JOBQ.filter(q => ['tired', 'family'].includes(q[0])), more = JOBQ.filter(q => !core.includes(q));
    return `<h3>Your work</h3><p class="intro">Your job now, or the one you’re about to start.</p>
      ${tog('you.unemp', 'I’m not working right now', 'Being out of work is one of the hardest things on life satisfaction in the research (about −1.01 points), and it tends to last until people find work again (Stutzer and Frey 2006; Clark et al. 2008). It reflects the situation, not the person.')}
      ${y.unemp ? '' : `
      ${moneyIn('you.pay', 'Pay before tax, per year', { curr: cur(y), tip: 'What counts is the percentage: a 10% raise moves the score the same amount at any salary. The research uses household income, so if you share finances with a partner, enter what you earn together.' + (cur(y) === 'CAD' ? ' Canadian dollars are converted to U.S. dollars for the score.' : '') })}
      <div class="grid2">${slider('you.hours', 'Hours you work a week', '0', '100', { min: 0, max: 100, f: 'hrs' })}
      ${slider('you.want', 'Hours you’d like to work', '0', '100', { min: 0, max: 100, f: 'hrs', tip: 'The research finds the number of hours doesn’t matter much on its own. What matters is working more than you’d like (Wooden, Warren and Drago 2009).' })}</div>
      ${slider('you.commute', 'Commute, one way', '0 min', '2 hours', { min: 0, max: 120, step: 5, f: 'min' })}
      ${core.map(([k, q, lo, hi]) => slider('you.' + k, q, lo, hi)).join('')}
      <details class="more"><summary>More about the job <span class="m">optional · starts at typical answers</span></summary>${more.map(([k, q, lo, hi]) => slider('you.' + k, q, lo, hi)).join('')}</details>`}`;
  }
  if (id === 'money') {
    const L = liv(y);
    return `<h3>Your money</h3><p class="intro">Your city sets the estimated taxes and rent. Your score uses your pay and how you feel about money.</p>
      <div class="q"><label class="qlab" for="youCity">Where you live, or will live ${info('Taxes are 2026 estimates for one person whose income is wages. Rent is half a typical 2-bedroom. Sources are on the Method page.')}</label>${citySel('youCity', 'data-p="you.city" data-struct', y.city)}
      <p class="est">About <b>${mny(L.tax.monthly, y)}</b> a month after tax <span class="badge">estimate</span></p></div>
      ${slider('you.stress', 'How stressed do you feel about money?', 'Not at all', 'Very', { tip: 'Having cash on hand predicts life satisfaction better than income does, mostly because it eases money worries (Ruberton et al. 2016).' })}
      ${moneyIn('you.cash', 'Cash in the bank', { curr: cur(y), tip: 'Checking and savings. Used for the “surprise $500 bill” check, and when comparing careers, to see how a year of saving would change your money worries.' })}
      <details class="more"><summary>Rent, costs and investments <span class="m">optional</span></summary>
        ${tog('you.share', 'I share a 2-bedroom with a partner or roommate', 'On: you pay half of a typical 2-bedroom. Off: you pay all of it.')}
        ${costIn('you', 'rent', 'Your rent per month', y)}
        ${costIn('you', 'other', 'Everything else per month', y, 'Food, transport, bills, fun. This starts at a placeholder (US$1,800, or about C$2,100), not data, so replace it with your own number.')}
        ${moneyIn('you.invest', 'Investments, not counting retirement accounts', { curr: cur(y) })}
        ${slider('you.buytime', 'How often do you pay to save time? Cleaners, takeout, delivery.', 'Never', 'All the time')}
        ${tog('adjust', 'Adjust pay for local prices', 'Off unless you turn it on. On: pay is restated in U.S.-average prices, so $100,000 in New York counts for less than $100,000 in Houston. This is a modelling choice; the studies don’t estimate it. It changes scores.')}
      </details>`;
  }
  if (id === 'people') return `<h3>Your relationships</h3><p class="intro">There’s no right answer here.</p>
      ${sel('you.partner', 'Relationship', PARTNER_OPTS, 'Being married adds about 0.3 points on average, and about twice that when your partner is also your best friend (Stutzer and Frey 2006; Grover and Helliwell 2014). Part of that is because happier people are more likely to marry.')}
      ${COUPLED.includes(y.partner) ? slider('you.bf', 'Is your partner your best friend?', 'Not really', 'Completely') : ''}
      ${sel('you.kids', 'Kids', KID_OPTS, 'Life satisfaction tends to rise in the year before and around a first birth, then settle back close to where it was (Myrskylä and Margolis 2014).')}
      <details class="more"><summary>Friends and family <span class="m">optional</span></summary>
      ${slider('you.friends', 'How connected do you feel to friends and family?', 'Not at all', 'Very', { tip: 'This doesn’t change your score: the studies here don’t give friendship its own life-satisfaction number. It feeds the “your people” check, and time with friends shows up in Your free time.' })}</details>`;
  if (id === 'health') return `<h3>Your health</h3><p class="intro">Answer however feels right. This stays on your device.</p>
      ${sel('you.health', 'Any long-term health condition or disability?', HEALTH_OPTS)}
      ${slider('you.anx', 'How often do you feel anxious or on edge?', 'Never', 'Nearly always', { tip: 'In the research, diagnosed depression or anxiety explains more of the differences in life satisfaction between people than income does (Clark et al. 2017). Your three answers set how much of that effect applies, up to the study’s −0.91.' })}
      ${slider('you.sad', 'How often do you feel down or hopeless?', 'Never', 'Nearly always')}
      ${slider('you.interf', 'How much do these feelings get in the way of daily life?', 'Not at all', 'A lot')}
      <p class="care">If things feel heavy, talk to someone you trust or a professional. In the U.S. and Canada, you can call or text 988 any time.</p>`;
  if (id === 'free') return `<h3>Your free time</h3><p class="intro">Last one, and it’s optional. Tick what you do outside work and roughly how many hours a week. This is measured separately: it shows how your free time feels in the moment, and isn’t added to your score.</p><div id="moodBox"></div>`;
  const MAIN = ['income', 'hours', 'tired', 'family', 'commute', 'cowork'];
  const row = k => `<div class="wrow"><label for="w.${k}">${PRIO[k]}</label><div class="wslide"><input type="range" id="w.${k}" data-p="w.${k}" data-f="w" min="0" max="10" step="1" value="${S.w[k]}" aria-valuetext="${S.w[k]}, ${wWord(S.w[k])}"><div class="ends"><span>Doesn’t matter</span><span>Matters a lot</span></div></div><output id="o-w.${k}" data-f="w">${fmtFns.w(S.w[k])}</output></div>`;
  const rest = M.WKEYS.filter(k => !MAIN.includes(k));
  const changed = rest.filter(k => +S.w[k] !== 5).length;
  return `<h3>What matters to you?</h3><p class="intro">Everyone’s different. Before the details of your life, tell the model what you care about.</p>
      <div class="wkey" aria-hidden="true"><span><b>0</b> Doesn’t matter to me</span><span><b>5</b> Average</span><span><b>10</b> Matters a lot</span></div>
      <p class="help wkey-note">5 is how much it matters to the average person in the research. 0 leaves it out of your score; 10 counts it twice as much.</p>
      ${MAIN.map(row).join('')}
      <details class="more" ${changed ? 'open' : ''}><summary>More priorities <span class="m">${rest.length} more · all start at 5</span></summary>${rest.map(row).join('')}</details>
      <p class="help">A job, a partner, money worries and your mental and physical health aren’t on this list. The research finds they matter for nearly everyone, so they always count.</p>
      <button class="btn small ghost" type="button" id="resetW">Reset to average</button>`;
}
function costIn(who, k, label, j, tip = '') {
  const auto = j[k + 'Auto'], L = liv(j);
  const id = who === 'you' ? `you-${k}` : `c${who}${k}`;
  return `<div class="q"><label class="qlab" for="${id}">${label}${tip ? ' ' + info(tip) : ''}</label>
    <div class="field"><span>${cur(j) === 'CAD' ? 'C$' : '$'}</span><input type="number" inputmode="numeric" min="0" step="50" id="${id}" value="${Math.round(L[k])}" data-cost="${who}.${k}">${auto ? '<em class="badge">estimate</em>' : `<button type="button" class="linkbtn sm" data-auto="${who}.${k}">use estimate</button>`}</div></div>`;
}
let stepDir = 0;
function renderSteps() {
  const n = STEPS.length;
  $('#progress').innerHTML = `<div class="ptrack"><i style="width:${(S.step + 1) / n * 100}%"></i></div>
    <ol class="steps" role="tablist" aria-label="Questions">${STEPS.map((s, i) => `<li><button type="button" role="tab" id="tab-${s.id}" aria-selected="${i === S.step}" aria-controls="stepPanel" class="${i < S.step ? 'done' : ''}" data-step="${i}">${s.title}</button></li>`).join('')}</ol>`;
  const p = $('#stepPanel');
  p.innerHTML = `<p class="stepno">Step ${S.step + 1} of ${n}</p>` + stepHTML(STEPS[S.step].id);
  p.setAttribute('aria-labelledby', 'tab-' + STEPS[S.step].id);
  if (STEPS[S.step].id === 'free') renderMood();
  p.querySelectorAll('input[type=range]').forEach(pctFill);
  if (stepDir && !reduceMotion()) { p.classList.remove('in-l', 'in-r'); void p.offsetWidth; p.classList.add(stepDir > 0 ? 'in-r' : 'in-l'); }
  stepDir = 0;
  $('#prevStep').disabled = S.step === 0;
  $('#nextStep').innerHTML = S.step === n - 1 ? 'See your story <span aria-hidden="true">↓</span>' : 'Next <span aria-hidden="true">→</span>';
}
function renderModel() { renderSteps(); renderModelOutputs(); }

function levers(y, w) {
  const base = yScore(y, w).raw, out = [];
  const tryL = (label, mod) => { const y2 = { ...y, ...mod }; const d = yScore(y2, w).raw - base; if (d > 0.004) out.push({ label, d }); };
  if (!y.unemp) {
    if (+y.hours > +y.want && +y.hours >= 35) tryL(`Working the ${y.want} hours you’d like`, { hours: +y.want });
    tryL('A 10% raise', { pay: +y.pay * 1.1 });
    if (+y.commute > 0) tryL(`A commute ${Math.min(15, +y.commute)} minutes shorter each way`, { commute: Math.max(0, +y.commute - 15) });
    [['tired', 'Feeling less tired after work'], ['family', 'Work taking less time from your people'], ['worry', 'Worrying less about work'], ['boss', 'Fewer last-minute schedule changes'], ['safety', 'Less physical risk']]
      .forEach(([k, l]) => tryL(l, { [k]: Math.max(1, +y[k] - 2) }));
    [['cowork', 'More supportive coworkers'], ['secure', 'More job security'], ['growth', 'More variety and learning'], ['promo', 'Better chances of promotion'], ['control', 'More say in how you work'], ['wfh', 'More working from home']]
      .forEach(([k, l]) => tryL(l, { [k]: Math.min(10, +y[k] + 2) }));
  } else tryL('Finding work', { unemp: false });
  tryL('Less stress about money', { stress: Math.max(1, +y.stress - 2) });
  tryL('Paying for a little help (cleaning, delivery)', { buytime: Math.min(10, +y.buytime + 2) });
  if (COUPLED.includes(y.partner)) tryL('Feeling closer to your partner', { bf: Math.min(10, +y.bf + 2) });
  if (M.strain(y) > 0) tryL('Anxiety or low mood easing a little', { anx: Math.max(1, +y.anx - 2), sad: Math.max(1, +y.sad - 2), interf: Math.max(1, +y.interf - 2) });
  return out.sort((a, b) => b.d - a.d);
}
const art = n => (/^(8|11|18)(\d\d)?$/.test(String(n)) || /^8/.test(String(n)) ? 'an' : 'a');
const payEquiv = (d, w = S.w) => {
  const wi = (+w.income) / 5;
  if (wi <= 0) return 'no raise could match it with pay weighted at 0';
  const x = Math.exp(d / (M.P.inc * wi)) - 1;
  const pc = Math.round(x * 100);
  return x > 10 ? 'more than a 1,000% raise' : `like ${art(pc)} ${pc}% raise`;
};
const cutEquiv = (d, w = S.w) => { // a loss of d points expressed as a pay cut
  const wi = (+w.income) / 5; if (wi <= 0) return null;
  return Math.round((1 - Math.exp(-Math.abs(d) / (M.P.inc * wi))) * 100);
};

function tradeoffs(y, r) {
  const out = [];
  if (y.unemp) { out.push(`In the research, being out of work weighs on life satisfaction by about <b>${fmt(r.c.job)}</b> while it lasts. It reflects a hard situation, not a personal failing, and it lifts when people find work.`); return out; }
  if (+y.hours > +y.want && r.c.hours < 0) {
    const pe = cutEquiv(r.c.hours);
    out.push(`You’re working <b>${y.hours} hours</b> when you’d like ${y.want}. That costs about ${fmt(r.c.hours)}${pe != null ? `, about as much as ${art(pe)} ${pe}% pay cut` : ''}.`);
  }
  if (+y.commute > 0 && r.c.commute < -0.005) { const pe = cutEquiv(r.c.commute); out.push(`Your ${y.commute}-minute commute each way costs about ${fmt(r.c.commute)}${pe != null ? ` (like ${art(pe)} ${pe}% pay cut)` : ''}.`); }
  if (r.c.tired + r.c.family + r.c.worry < -0.1) out.push(`Feeling worn out, thinking about work when you’re off and having less time for people add up to <b>${fmt(r.c.tired + r.c.family + r.c.worry)}</b>. They often come with long hours, so they tend to move together.`);
  if (r.c.cushion < -0.05) out.push(`Money stress costs about <b>${fmt(r.c.cushion)}</b>. In the research, savings in the bank ease this more than a higher salary does.`);
  if (r.c.income > 0.05 && (r.c.tired + r.c.hours) < -0.15) out.push(`Your pay adds ${fmt(r.c.income)}, while the hours and tiredness that come with it take ${fmt(r.c.tired + r.c.hours)}.`);
  return out.slice(0, 3);
}

function renderModelOutputs() {
  const y = S.you, r = yScore();
  bloom($('#bloom'), r.c, { names: NAMES, score: r.score });
  tween($('#scoreNum'), r.score);
  $('#scoreCard').dataset.v = r.score;
  $('#pillScore').textContent = r.score.toFixed(1);
  const diff = r.score - M.BASE;
  $('#scoreDelta').innerHTML = Math.abs(diff) < 0.05 ? 'Right at the average of 7.16' : `<b class="${diff > 0 ? 'up' : 'dn'}">${fmt(diff, 1)}</b> from the average of 7.16`;
  $('#scorePct').textContent = 'A starting point for reflection, not a verdict on your life.';
  $('#floor').innerHTML = M.floorChecks(y).map(([l, ok]) => `<li class="${ok ? '' : 'no'}">${l}</li>`).join('');

  // story cards
  const e = Object.entries(r.c).filter(([, v]) => Math.abs(v) >= 0.01);
  const up = e.filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]).slice(0, 3);
  const lv = levers(y, S.w);
  const mx = Math.max(0.05, ...up.map(([, v]) => v), ...lv.slice(0, 3).map(l => l.d));
  const mini = (label, v, cls, sub = '') => `<li><div class="mrow"><span>${esc(label)}</span><b>${fmt(v)}</b></div><div class="mbar ${cls}"><i style="width:${Math.min(100, Math.abs(v) / mx * 100)}%"></i></div>${sub ? `<p class="m">${sub}</p>` : ''}</li>`;
  $('#stLift').innerHTML = up.length ? `<ul class="minis">${up.map(([k, v]) => mini(NAMES[k], v, 'pos', domainOf(k))).join('')}</ul>` : '<p class="m">Nothing stands out yet. That usually changes once you’ve filled in your work and your people.</p>';
  $('#stGrow').innerHTML = lv.length ? `<ul class="minis">${lv.slice(0, 3).map(l => mini(l.label, l.d, 'grow', payEquiv(l.d))).join('')}</ul>` : `<p class="m empty">${faceSVG(10, 'tiny')} Nothing within reach would move your score much. You’re already near the top of each scale.</p>`;
  const tr = tradeoffs(y, r);
  $('#stTrade').innerHTML = tr.length ? tr.map(t => `<p>${t}</p>`).join('') : `<p class="m empty">${faceSVG(9, 'tiny')} No big trade-offs show up in your answers.</p>`;
  const avgW = Object.fromEntries(M.WKEYS.map(k => [k, 5])), ra = yScore(y, avgW);
  const pd = M.WKEYS.map(k => [k, (r.c[k] || 0) - (ra.c[k] || 0)]).filter(([, v]) => Math.abs(v) >= 0.005).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1])).slice(0, 6);
  $('#stPrio').innerHTML = pd.length
    ? `<p>Weighting things your way moves your score by <b>${fmt(r.score - ra.score)}</b> compared with the average person’s priorities.</p><div id="prioBars" class="chart-host"></div>`
    : `<p class="m empty">${faceSVG(8, 'tiny')} <span>Everything is weighted like the average person. Change that in <button type="button" class="linkbtn" data-step="${stepOf('weights')}" data-go>Priorities</button> and this card will show what your choices change.</span></p>`;
  if (pd.length) hbars($('#prioBars'), pd.map(([k, v]) => ({ label: NAMES[k], value: v, html: `<b>${NAMES[k]}</b><br>Your weight ${S.w[k]} vs. 5<br>${fmt(v)} points` })), { labelW: 190, width: 460 });

  $('#moneyCard').innerHTML = moneyHTML(y, liv(y));
  if (!$('#fullBreak').open) $('#fullBreak').dataset.stale = '1'; else renderBreakdown(r, lv);
  renderDomains(r);
  renderFreeCard();
}
function renderBreakdown(r = yScore(), lv = levers(S.you, S.w)) {
  $('#fullBreak').dataset.stale = '';
  waterfall($('#waterfall'), M.BASE, Object.entries(r.c), r.score, { names: NAMES });
  const rows = Object.entries(r.c).filter(([, v]) => Math.abs(v) >= 0.005).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1]));
  $('#wfTable').innerHTML = `<div class="tablewrap"><table><thead><tr><th>Factor</th><th class="num">Points</th></tr></thead><tbody><tr><td>Average person (start)</td><td class="num">${M.BASE.toFixed(2)}</td></tr>${rows.map(([k, v]) => `<tr><td>${NAMES[k]}</td><td class="num">${fmt(v)}</td></tr>`).join('')}<tr><th>Your score</th><th class="num">${r.score.toFixed(2)}</th></tr></tbody></table></div>`;
  if (lv.length) hbars($('#levers'), lv.slice(0, 8).map(l => ({ label: l.label, value: l.d, html: `<b>${esc(l.label)}</b><br>${fmt(l.d)} points<br><span class="m">${payEquiv(l.d)}</span>` })), { labelW: 270, width: 520 });
  else $('#levers').innerHTML = '<p class="note">Nothing in reach would raise your score by much.</p>';
  histogram($('#scoreHist'), M.SOEP_DIST, { mark: r.score, markLabel: 'You', height: 170 });
  $('#histNote').textContent = `In a large German survey, about ${Math.round(M.percentile(r.score) * 100)}% of people gave an answer below ${r.score.toFixed(1)}. Most people answer between 5 and 9.`;
}

/** The month's money: taxes, housing, other costs and what's left, plus purchasing power. */
function moneyHTML(j, L) {
  const c = T.city(j.city), cu = c.cur, grossM = (+j.pay || 0) / 12, taxM = L.tax.total / 12;
  const take = L.take, left = take - L.rent - L.other;
  const parts = [['tax', 'Taxes', j.takeAuto ? taxM : Math.max(0, grossM - take)], ['rent', 'Rent', L.rent], ['other', 'Everything else', L.other], ['left', left >= 0 ? 'Left to save' : 'Short each month', Math.abs(left)]];
  const tag = { tax: j.takeAuto ? 'estimate' : 'your number', rent: j.rentAuto ? 'typical, from data' : 'your number', other: j.otherAuto ? 'placeholder' : 'your number', left: '' };
  const tot = Math.max(1, parts.reduce((a, [, , v]) => a + v, 0));
  const real = T.toUSDReal(take, j.city);
  const pp = c.cur === 'CAD'
    ? `Adjusted for prices (C$${T.FX.ppp.toFixed(2)} buys about what US$1 buys), that’s like <b>${T.money(real)}</b> a month in the U.S. Price gaps between Canadian cities aren’t included.`
    : `Prices in ${c.name} are about <b>${Math.round(Math.abs(c.rpp - 100))}% ${c.rpp >= 100 ? 'above' : 'below'}</b> the U.S. average, so that buys what about <b>${T.money(real)}</b> would elsewhere.`;
  return `<div class="flow" role="img" aria-label="Monthly money: ${parts.map(([, l, v]) => `${l} ${T.money(v, cu)}`).join(', ')}">${parts.map(([k, l, v]) => `<i class="f-${k}${k === 'left' && left < 0 ? ' short' : ''}" style="flex-basis:${v / tot * 100}%" data-tip="${esc(`<b>${l}</b><br>${T.money(v, cu)} a month`)}"></i>`).join('')}</div>
    <dl class="mlist">${parts.map(([k, l, v]) => `<div><dt><span class="sw f-${k}${k === 'left' && left < 0 ? ' short' : ''}"></span>${l}</dt><dd>${T.money(v, cu)}</dd>${tag[k] ? `<span class="src">${tag[k]}</span>` : ''}</div>`).join('')}</dl>
    <p class="m">${T.money(grossM, cu)} a month before tax becomes <b>${T.money(take, cu)}</b> after tax in ${esc(c.name)}${j.takeAuto ? ` (about ${Math.round(L.tax.rate * 100)}% goes to tax)` : ''}. ${pp} Change rent and costs in the Money step.</p>
    <details class="taxd"><summary>Tax detail</summary><table><tbody>${L.tax.lines.map(([l, v]) => `<tr><td>${esc(l)}</td><td class="num">${T.money(v, cu)}</td></tr>`).join('')}<tr><th>Total per year</th><th class="num">${T.money(L.tax.total, cu)}</th></tr></tbody></table>
    <p class="m">2026 rules for one person whose income is wages, with the standard deduction or basic credits. Leaves out disability and paid-leave premiums, retirement contributions and other deductions or credits. An estimate, not tax advice.</p></details>`;
}

function renderMood() {
  const y = S.you;
  const shown = ACTS.filter(a => TOP_ACTS.includes(a.key) || S.extraActs.includes(a.key));
  const rest = ACTS.filter(a => !shown.includes(a));
  const m = M.moodScore(y, ACTS);
  $('#moodBox').innerHTML = `<div class="mood"><span class="n">${fmt(m.total)}</span><span class="m">points of happiness in a typical waking hour (0–100 scale)</span></div>
    <div class="acts">${shown.map(a => {
      const s = y.acts[a.key];
      return `<div class="act"><input type="checkbox" id="act-${a.key}" data-act="${a.key}" ${s.on ? 'checked' : ''} aria-label="${esc(a.label)}"><label for="act-${a.key}">${esc(a.label)} <span class="m">${a.effect == null ? 'you rate it' : '+' + a.effect.toFixed(2)}</span></label>
        <input type="range" min="0" max="30" step="0.5" value="${s.h}" data-acth="${a.key}" aria-label="Hours a week: ${esc(a.label)}"><output>${s.h}h</output></div>`;
    }).join('')}</div>
    ${rest.length ? `<div class="q"><label class="qlab" for="addAct">Add another activity</label><select id="addAct"><option value="">Choose…</option>${rest.map(a => `<option value="${a.key}">${esc(a.label)}</option>`).join('')}</select></div>` : ''}
    ${S.extraActs.includes('other') ? slider('you.lift', 'How good is your “something else”?', 'Not at all', 'As good as a concert') : ''}
    ${slider('you.wander', 'How often is your mind somewhere other than what you’re doing?', 'Rarely', 'Almost always', { tip: 'People’s minds wander 46.9% of the time, and they’re less happy when it does (Killingsworth and Gilbert 2010).' })}`;
  $('#moodBox').querySelectorAll('input[type=range]').forEach(pctFill);
}

// ---------------- what if ----------------
const PRESETS = [
  { id: 'lesswork', label: 'Earn 20% less, work 15 fewer hours', set: () => ({ payPct: -20, hoursDelta: -15 }) },
  { id: 'nocommute', label: 'No commute', set: () => ({ commute: 0 }) },
  { id: 'people', label: 'More time with your people', set: y => ({ family: Math.max(1, +y.family - 3) }) },
  { id: 'rested', label: 'Feel less worn out', set: y => ({ tired: Math.max(1, +y.tired - 3) }) },
  { id: 'cushion', label: 'Build some savings', set: y => ({ stress: Math.max(1, +y.stress - 3) }) },
  { id: 'outsource', label: 'Pay for some help at home', set: y => ({ buytime: Math.min(10, +y.buytime + 4) }) },
  { id: 'married', label: 'Get married', set: () => ({ partner: 'married' }) },
  { id: 'double', label: 'Double your pay', set: () => ({ payPct: 100 }) },
];
function applyWI(y, wi, link) {
  const z = { ...y };
  if (wi.city && wi.city !== y.city) { // a move: pay and cash stay in the same real money, converted at market rates
    z.city = wi.city;
    z.pay = T.convertMarket(+y.pay, y.city, wi.city); z.cash = T.convertMarket(+y.cash, y.city, wi.city);
    z.takeAuto = true; z.rentAuto = true; z.otherAuto = true;
  }
  if (wi.payPct != null) z.pay = +z.pay * (1 + wi.payPct / 100);
  if (wi.hoursDelta != null) z.hours = Math.max(0, +y.hours + wi.hoursDelta);
  for (const k of ['commute', 'tired', 'family', 'worry', 'cowork', 'wfh', 'stress', 'buytime', 'partner', 'bf']) if (wi[k] != null) z[k] = wi[k];
  if (link && (wi.hoursDelta || 0) < 0) {
    const cut = -wi.hoursDelta / 10;
    if (wi.tired == null) z.tired = Math.max(1, +y.tired - cut);
    if (wi.family == null) z.family = Math.max(1, +y.family - cut);
  }
  return z;
}
function renderWhatIf() {
  const y = S.you, wi = S.wi;
  $('#wiPresets').innerHTML = PRESETS.map(p => {
    const vals = p.set(y), on = Object.entries(vals).every(([k, v]) => wi[k] === v);
    return `<button type="button" class="chip" data-preset="${p.id}" aria-pressed="${on}">${p.label}</button>`;
  }).join('');
  const val = (k, dflt) => wi[k] ?? dflt;
  const coupled = COUPLED.includes(val('partner', y.partner));
  $('#wiControls').innerHTML = `
    ${y.unemp ? '<p class="help">You said you’re not working right now, so job changes won’t show up. You can change that in <a href="#/model">Your model</a>.</p>' : ''}
    <p class="lever-h">Work and pay</p>
    ${slider('wi.payPct', `Pay change <span class="m">from ${mny(+y.pay, y)}</span>`, '−60%', '+100%', { min: -60, max: 100, step: 5, f: 'pct', value: val('payPct', 0) })}
    ${slider('wi.hoursDelta', `Hours a week <span class="m">you work ${y.hours}, want ${y.want}</span>`, '−40', '+30', { min: -40, max: 30, f: 'dh', value: val('hoursDelta', 0) })}
    <label class="tog"><input type="checkbox" id="wiLink" ${S.wiLink ? 'checked' : ''}> <span>Assume fewer hours also means less tired and more time for people</span>${info('My assumption, not a study’s: for every 10 hours cut, feeling worn out and losing time with people each drop 1 point.')}</label>
    ${slider('wi.commute', 'Commute, one way', '0 min', '2 hours', { min: 0, max: 120, step: 5, f: 'min', value: val('commute', +y.commute) })}
    <details class="more"><summary>More about work</summary>
    ${slider('wi.tired', 'Worn out after work', 'Never', 'Every day', { value: val('tired', +y.tired) })}
    ${slider('wi.family', 'Work cuts into time with people', 'Never', 'Always', { value: val('family', +y.family) })}
    ${slider('wi.worry', 'Thinking about work when off', 'Never', 'Always', { value: val('worry', +y.worry) })}
    ${slider('wi.cowork', 'Supportive coworkers', 'Not at all', 'Very', { value: val('cowork', +y.cowork) })}
    ${slider('wi.wfh', 'Working from home', 'Never', 'Whenever I want', { value: val('wfh', +y.wfh) })}</details>
    <p class="lever-h">Money, place and people</p>
    <div class="q"><label class="qlab" for="wiCity">Move to ${info('Taxes, rent and costs switch to the new city. Pay and savings move across at market exchange rates. Within the U.S., a move changes your money but not your score, unless “Adjust pay for local prices” is on, because the research doesn’t depend on the city.')}</label>${citySel('wiCity', 'data-p="wi.city" data-struct', val('city', y.city))}</div>
    ${slider('wi.stress', 'Stress about money', 'Not at all', 'Very', { value: val('stress', +y.stress) })}
    ${slider('wi.buytime', 'Paying to save time', 'Never', 'All the time', { value: val('buytime', +y.buytime) })}
    <div class="q"><label class="qlab" for="wi.partner">Relationship</label><select id="wi.partner" data-p="wi.partner" data-struct>${PARTNER_OPTS.map(([a, b]) => `<option value="${a}" ${a === val('partner', y.partner) ? 'selected' : ''}>${b}</option>`).join('')}</select></div>
    ${coupled ? slider('wi.bf', 'Partner is also your best friend', 'Not really', 'Completely', { value: val('bf', +y.bf) }) : ''}`;
  $('#wiControls').querySelectorAll('input[type=range]').forEach(pctFill);
  renderWhatIfOut();
}
function renderWhatIfOut() {
  const y = S.you, z = applyWI(y, S.wi, S.wiLink);
  const a = yScore(y), b = yScore(z), d = b.score - a.score;
  $('#wiNow').textContent = a.score.toFixed(1);
  tween($('#wiThen'), b.score, { digits: 1 });
  const dEl = $('#wiDelta');
  dEl.className = 'wi-delta ' + (d > 0.004 ? 'pos' : d < -0.004 ? 'neg' : '');
  dEl.textContent = Math.abs(d) < 0.005 ? 'Pick a scenario, or fine-tune below, to see what changes.' : `${fmt(d)} points${Math.abs(d) < 0.1 ? ', a small change' : ''}`;
  $('#wiPillScore').textContent = `${b.score.toFixed(1)}  (${fmt(d)})`;
  bloom($('#wiBloom'), b.c, { names: NAMES, score: b.score, size: 300 });
  const ch = Object.keys(b.c).map(k => [k, b.c[k] - a.c[k]]).filter(([, v]) => Math.abs(v) >= 0.005).sort((p, q) => Math.abs(q[1]) - Math.abs(p[1]));
  if (ch.length) hbars($('#wiBars'), ch.map(([k, v]) => ({ label: NAMES[k], value: v })), { labelW: 170, width: 400 });
  else $('#wiBars').innerHTML = '';
  const La = liv(y), Lb = liv(z), lefta = La.take - La.rent - La.other, leftb = Lb.take - Lb.rent - Lb.other;
  const moved = z.city !== y.city || Math.abs(leftb - lefta) > 0.5;
  $('#wiMoney').innerHTML = moved ? `<p><span class="m">Left over each month</span><br><b>${mny(lefta, y)}</b> <span aria-hidden="true">→</span> <b>${mny(leftb, z)}</b>${z.city !== y.city ? ` <span class="m">in ${esc(T.city(z.city).name)}</span>` : ''}</p>` : '';
  const notes = [];
  const wi = S.wi;
  if (wi.hoursDelta && !y.unemp) {
    const band = h => (h > +y.want ? (M.P.overBand.find(([t]) => h >= t) || [0, 0])[1] : 0);
    if (band(+y.hours) === band(z.hours)) notes.push(`Why so little change from the hours? You’d still be ${z.hours > +y.want ? 'working more than you’d like, in the same range' : 'at or under the hours you’d like'}. The study measures the gap in ranges, not hour by hour (Wooden, Warren and Drago 2009), so the change only shows up once you cross into a new range.`);
    else notes.push('Working more than you’d like costs −0.13 at 35–40 hours, −0.16 at 41–49 and −0.21 at 50 or more (Wooden, Warren and Drago 2009). The study has no estimate under 35 hours.');
  }
  if (wi.payPct) notes.push(`Pay counts in percentages: a ${Math.abs(wi.payPct)}% ${wi.payPct < 0 ? 'cut' : 'raise'} moves the score the same amount at any salary (Stutzer and Frey 2006).`);
  if (wi.commute != null && wi.commute !== +y.commute) notes.push('Each minute of daily commuting costs about 0.002 points, an estimate that compares lottery wins with commuting studies (Lindqvist et al. 2020, §5.3).');
  if (wi.partner && wi.partner !== y.partner) notes.push('Part of the link between marriage and happiness is that happier people are more likely to marry. Stutzer and Frey still find an effect when they follow the same people over time.');
  if (z.city !== y.city) notes.push(S.adjust || T.city(z.city).cur !== T.city(y.city).cur ? 'Moving changes how your pay is read: it is converted between currencies' + (S.adjust ? ' and restated in U.S.-average prices.' : '.') : 'The score doesn’t change with a move inside the U.S. unless you turn on “adjust pay for local prices” in Your model, Money step. The money picture above does change.');
  if (S.wiLink && (wi.hoursDelta || 0) < 0) notes.push('You’ve assumed fewer hours also means less tiredness and more time for people.');
  notes.push('These are average effects from studies of many people, not a forecast for you.');
  $('#wiNotes').innerHTML = notes.map(n => `<p>${n}</p>`).join('');
}

// ---------------- compare: careers ----------------
function careerResults() { return S.careers.map(j => cScore(j)); }
function renderCompare() {
  document.querySelectorAll('[data-ctab]').forEach(b => b.setAttribute('aria-pressed', b.dataset.ctab === S.ctab));
  $('#c-year').hidden = S.ctab !== 'year'; $('#c-life').hidden = S.ctab !== 'life';
  if (S.ctab === 'year') renderCareers(); else renderLife();
}
function renderCareers() {
  const n = S.careers.length;
  $('#carAdd').innerHTML = Object.entries(CAREER_PRESETS).filter(([k]) => k !== 'custom').map(([k, p]) => `<button type="button" class="chip" data-add="${k}" ${n >= 4 ? 'disabled' : ''}>+ ${p.name}</button>`).join('') + (n >= 4 ? '<span class="m" style="align-self:center">That’s four. Remove one to add another.</span>' : '');
  $('#addOwn').querySelectorAll('input,button').forEach(x => { x.disabled = n >= 4; });
  $('#carCards').innerHTML = S.careers.map((j, i) => `<details class="ccard" style="--c:${COLORS[j.color]}" ${S.openCard === i ? 'open' : ''} data-card="${i}">
    <summary><span class="swatch"></span><b>${esc(j.name)}</b><span class="m">${esc(T.city(j.city).name)} · ${mny(+j.pay, j)} · ${j.hours} hrs</span><span class="chev" aria-hidden="true"></span></summary>
    <div class="ccbody">
    <div class="head"><input type="text" value="${esc(j.name)}" data-c="${i}.name" aria-label="Career name"><button class="rm" type="button" data-rm="${i}" ${n <= 1 ? 'hidden' : ''} aria-label="Remove ${esc(j.name)}">Remove</button></div>
    <div class="grid2">
      <div class="q"><label class="qlab" for="c${i}city">City</label>${citySel(`c${i}city`, `data-c="${i}.city" data-cstruct`, j.city)}</div>
      <div class="q"><label class="qlab" for="c${i}pay">Pay before tax, per year</label><div class="field"><span>${cur(j) === 'CAD' ? 'C$' : '$'}</span><input id="c${i}pay" type="number" inputmode="numeric" min="0" step="5000" value="${j.pay}" data-c="${i}.pay"></div></div>
    </div>
    <div class="grid2">${costIn(i, 'take', 'Take-home pay, per month', j)}${costIn(i, 'rent', 'Rent, per month', j)}</div>
    <div class="grid2">${costIn(i, 'other', 'Other living costs, per month', j)}<div class="q"><label class="tog" style="margin-top:26px"><input type="checkbox" data-c="${i}.share" data-cstruct ${j.share ? 'checked' : ''}> <span>Share a 2-bedroom</span></label></div></div>
    ${cSlider(i, 'hours', 'Hours a week', 0, 100, 1, 'hrs', '0', '100')}
    ${cSlider(i, 'commute', 'Commute, one way', 0, 120, 5, 'min', '0 min', '2 hours')}
    <details class="more"><summary>Job conditions</summary>${JOBQ.map(([k, q, lo, hi]) => cSlider(i, k, q, 1, 10, 1, 'score', lo, hi)).join('')}
    <p class="help">Prestige isn’t scored: it drives choices but not expected happiness (Benjamin et al. 2014).</p></details>
    </div></details>`).join('');
  $('#carCards').querySelectorAll('input[type=range]').forEach(pctFill);
  renderCareerOut();
}
function cSlider(i, k, label, min, max, step, f, lo, hi) {
  const v = S.careers[i][k];
  return `<div class="q"><div class="qh"><label for="c${i}${k}">${label}</label><output class="val" id="o-c${i}${k}">${esc(fmtFns[f](v))}</output></div>
  <input type="range" id="c${i}${k}" data-c="${i}.${k}" data-f="${f}" min="${min}" max="${max}" step="${step}" value="${v}"><div class="ends"><span>${lo}</span><span>${hi}</span></div></div>`;
}
function renderCareerOut() {
  const R = careerResults(), C = S.careers;
  const order = R.map((r, i) => i).sort((a, b) => R[b].score - R[a].score);
  const ex = $('#carRes').children;
  const same = ex.length === C.length && [...ex].every((n, i) => n.dataset.k === `${C[i].color}`);
  if (!same) $('#carRes').innerHTML = C.map((j, i) => `<div class="cres" data-k="${j.color}" style="--c:${COLORS[j.color]}"><div class="rank"></div><div class="nm"></div><div class="sc" data-v="7.16">7.16</div><div class="meta"></div><div class="meter"><i></i></div></div>`).join('');
  [...$('#carRes').children].forEach((node, i) => {
    const r = R[i], rank = order.indexOf(i), j = C[i];
    node.classList.toggle('top', rank === 0 && C.length > 1);
    node.querySelector('.rank').textContent = C.length < 2 ? 'Your option' : rank === 0 ? 'Best fit for your priorities' : `#${rank + 1} for your priorities`;
    node.querySelector('.nm').innerHTML = `<span>${esc(j.name || 'Career ' + (i + 1))}</span><span class="m">${esc(T.city(j.city).name)}</span>`;
    tween(node.querySelector('.sc'), r.score, { digits: 1 });
    node.querySelector('.meta').innerHTML = `${mny(r.L.take, j)} a month after tax · ${r.save >= 0 ? 'saves' : 'short'} ${mny(Math.abs(r.save), j)}`;
    node.querySelector('.meter i').style.width = `${r.score * 10}%`;
  });
  if (C.length < 2) { $('#carDiff').innerHTML = $('#carFlip').innerHTML = '<p class="note">Add a second career to compare.</p>'; $('#carDiffSub').textContent = ''; }
  else {
    const [a, b] = order, A = C[a], B = C[b];
    const items = Object.keys(R[a].c).map(k => [k, R[a].c[k] - R[b].c[k]]).filter(([, v]) => Math.abs(v) >= 0.005).sort((p, q) => Math.abs(q[1]) - Math.abs(p[1])).slice(0, 8);
    const gap = R[a].score - R[b].score;
    $('#carDiffSub').innerHTML = `<b>${esc(A.name)}</b> vs. <b>${esc(B.name)}</b>, ${gap.toFixed(2)} points apart${gap < 0.1 ? ', close enough to call a tie' : ''}. Bars to the right favour ${esc(A.name)}.`;
    hbars($('#carDiff'), items.map(([k, v]) => ({ label: NAMES[k], value: v, html: `<b>${NAMES[k]}</b><br>${fmt(v)} points in favour of ${esc(v >= 0 ? A.name : B.name)}` })), { labelW: 200, width: 480 });
    const scorer = (y, j, ww) => cScore(j, ww);
    const flips = M.WKEYS.map(k => ({ k, t: M.crossover(S.you, A, S.you, B, S.w, k, scorer) })).filter(f => f.t != null && f.t >= 0 && f.t <= 10)
      .sort((p, q) => Math.abs(p.t - S.w[p.k]) - Math.abs(q.t - S.w[q.k])).slice(0, 4);
    $('#carFlip').innerHTML = flips.length ? flips.map(f => {
      const up = f.t > S.w[f.k];
      return `<p>If <b>${PRIO[f.k].toLowerCase()}</b> mattered ${up ? 'more than' : 'less than'} <b>${f.t.toFixed(1)}/10</b> to you (now ${S.w[f.k]}), <b>${esc(B.name)}</b> would come out ahead.</p>`;
    }).join('') : '<p>No single priority would swap them. The gap comes from several things at once, or from parts of life that always count.</p>';
  }
  $('#carMoney').innerHTML = `<table><thead><tr><th>Career</th><th>City</th><th class="num">Pay</th><th class="num">Taxes</th><th class="num">Take-home / mo</th><th class="num">Rent / mo</th><th class="num">Other / mo</th><th class="num">Left / mo</th><th class="num">Take-home, U.S. prices ${info('Take-home ÷ the city’s price level (BEA Regional Price Parity, 2024), or converted at purchasing-power parity for Canada. Shown in U.S. dollars.')}</th></tr></thead><tbody>
    ${C.map((j, i) => { const L = R[i].L; return `<tr><td><span class="swatch" style="--c:${COLORS[j.color]}"></span>${esc(j.name)}</td><td>${esc(T.city(j.city).name)}</td><td class="num">${mny(+j.pay, j)}</td><td class="num">${j.takeAuto ? mny(L.tax.total, j) : '—'}</td><td class="num">${mny(L.take, j)}</td><td class="num">${mny(L.rent, j)}</td><td class="num">${mny(L.other, j)}</td><td class="num ${R[i].save < 0 ? 'cell-neg' : ''}">${mny(R[i].save, j)}</td><td class="num">${T.money(T.toUSDReal(L.take, j.city))}</td></tr>`; }).join('')}</tbody></table>`;
  const keys = [...new Set(R.flatMap(r => Object.keys(r.c).filter(k => Math.abs(r.c[k]) >= 0.005)))];
  $('#carTable').innerHTML = `<table><thead><tr><th>Factor</th>${C.map(j => `<th class="num"><span class="swatch" style="--c:${COLORS[j.color]}"></span>${esc(j.name)}</th>`).join('')}</tr></thead><tbody>
    <tr><td>Average person (start)</td>${C.map(() => `<td class="num">${M.BASE.toFixed(2)}</td>`).join('')}</tr>
    ${keys.map(k => `<tr><td>${NAMES[k]}</td>${R.map(r => { const v = r.c[k] || 0; return `<td class="num ${v > 0.004 ? 'cell-pos' : v < -0.004 ? 'cell-neg' : ''}">${Math.abs(v) < 0.005 ? '·' : fmt(v)}</td>`; }).join('')}</tr>`).join('')}
    <tr><th>Score</th>${R.map(r => `<th class="num">${r.score.toFixed(2)}</th>`).join('')}</tr></tbody></table>`;
}

// ---------------- compare: lifetime ----------------
const stageJob = src => scoreJob(src === 'you' ? S.you : S.careers[src] || S.you);
function pathSeries(path) {
  const H = S.life.horizon, vals = [];
  const st = path.stages;
  let t = 0;
  for (let s = 0; s < st.length && t < H; s++) {
    const yrs = s === st.length - 1 ? H - t : Math.min(+st[s].years || 0, H - t);
    const job = stageJob(st[s].src), prev = s > 0 ? stageJob(st[s - 1].src) : null;
    for (let k = 0; k < yrs; k++, t++) {
      let incomeEffect = null;
      if (S.life.adapt && prev && +prev.pay !== +job.pay) {
        const p0 = Math.max(+prev.pay, 1000), p1 = Math.max(+job.pay, 1000);
        incomeEffect = M.P.inc * (Math.log(p0 / M.P.ref) + M.adaptWeight(k) * Math.log(p1 / p0));
      }
      vals.push(M.scoreYear(S.you, job, S.w, { incomeEffect }).score);
    }
  }
  return vals;
}
function renderLife() {
  const L = S.life;
  $('#lifeCtrl').innerHTML = `
    <div class="grp"><p class="qlab">How much the future counts (β) ${info('Each year further out counts β times as much as the year before. We used 0.97 in class; Benjamin et al. (2014, p. 16) find people act more like 0.91.')}</p><div class="seg" role="group" aria-label="Discount factor">
      <button type="button" data-beta="class" aria-pressed="${L.mode === 'class'}">0.97 · class</button>
      <button type="button" data-beta="benjamin" aria-pressed="${L.mode === 'benjamin'}">0.91 · Benjamin et al.</button>
      <button type="button" data-beta="custom" aria-pressed="${L.mode === 'custom'}">Custom</button></div>
      ${L.mode === 'custom' ? `<div class="q"><div class="qh"><label for="lifeBeta">β</label><output class="val" id="o-lifeBeta">${L.beta.toFixed(2)}</output></div><input type="range" id="lifeBeta" min="0.80" max="1" step="0.01" value="${L.beta}"></div>` : ''}</div>
    <div class="grp"><div class="q" style="border:0;padding:0"><div class="qh"><label for="lifeH">Years to add up</label><output class="val" id="o-lifeH">${L.horizon} yrs</output></div><input type="range" id="lifeH" min="5" max="45" step="1" value="${L.horizon}"></div></div>
    <div class="grp"><label class="tog"><input type="checkbox" id="lifeAdapt" ${L.adapt ? 'checked' : ''}> <span>Let raises wear off over time</span>${info('People get used to raises: about 65% of the effect fades within 4 years (Di Tella et al. 2010). Off unless you turn it on.')}</label></div>`;
  $('#lifeCtrl').querySelectorAll('input[type=range]').forEach(pctFill);
  renderPaths(); renderLifeOut();
}
function renderPaths() {
  const L = S.life;
  const srcOpts = cu => [['you', 'Your current job'], ...S.careers.map((c, i) => [i, c.name])].map(([v, l]) => `<option value="${v}" ${String(v) === String(cu) ? 'selected' : ''}>${esc(l)}</option>`).join('');
  $('#pathEditors').innerHTML = L.paths.map((p, pi) => {
    let used = 0;
    return `<section class="card" style="--c:${COLORS[pi]}"><div class="head"><span class="swatch"></span><input type="text" class="txt" value="${esc(p.name)}" data-pname="${pi}" aria-label="Path name"></div>
      ${p.stages.map((s, si) => {
        const last = si === p.stages.length - 1;
        const yrs = last ? Math.max(0, L.horizon - used) : +s.years; used += last ? 0 : +s.years;
        return `<div class="stage"><select data-stsrc="${pi}.${si}" aria-label="Stage ${si + 1} career">${srcOpts(s.src)}</select>
          <div class="yrs">${last ? `<span class="m">${yrs} yrs (the rest)</span>` : `<input type="number" min="1" max="40" value="${s.years}" data-styrs="${pi}.${si}" aria-label="Years in stage ${si + 1}"><span class="m">yrs</span>`}</div>
          <button class="rmx" type="button" data-strm="${pi}.${si}" ${p.stages.length <= 1 ? 'hidden' : ''} aria-label="Remove stage ${si + 1}">×</button></div>`;
      }).join('')}
      ${p.stages.length < 4 ? `<button class="btn small ghost" type="button" data-stadd="${pi}">+ Add a stage</button>` : ''}</section>`;
  }).join('');
}
function renderLifeOut() {
  const L = S.life, H = L.horizon;
  const series = L.paths.map((p, i) => ({ name: p.name || `Path ${i + 1}`, color: HEX[i], values: pathSeries(p) }));
  const lt = series.map(s => M.lifetime(s.values, L.beta));
  const avg = series.map(s => s.values.reduce((a, b) => a + b, 0) / s.values.length);
  const better = lt[0] >= lt[1] ? 0 : 1, gap = Math.abs(lt[0] - lt[1]);
  $('#lifeRes').innerHTML = series.map((s, i) => `<div class="cres ${i === better && gap >= 0.005 ? 'top' : ''}" style="--c:${COLORS[i]}"><div class="rank">${i === better && gap >= 0.005 ? 'Higher over a lifetime' : 'Over a lifetime'}</div>
    <div class="nm"><span>${esc(s.name)}</span></div><div class="sc">${lt[i].toFixed(1)}</div>
    <div class="meta">${lt[i].toFixed(2)} with β = ${L.beta.toFixed(2)} · ${avg[i].toFixed(2)} without discounting</div></div>`).join('');
  lines($('#lifeChart'), series, { labels: false });
  $('#lifeChart').insertAdjacentHTML('afterbegin', `<div class="legend-row">${series.map(s => `<span><span class="sw" style="background:${s.color}"></span>${esc(s.name)}</span>`).join('')}</div>`);
  weightStrip($('#lifeStrip'), L.beta, H);
  const share5 = M.weightShare(L.beta, Math.min(5, H), H);
  $('#lifeNote').innerHTML = `With β = ${L.beta.toFixed(2)}, the first ${Math.min(5, H)} of ${H} years carry <b>${Math.round(share5 * 100)}%</b> of the weight. ${L.beta < 0.95 ? 'A low β favours paths that are good early.' : 'A β close to 1 counts later years almost as much as today.'} Only the job changes from year to year; the rest of your life stays as you described it, and savings aren’t carried forward, so scores can differ a little from “This year”.`;
}

// ---------------- method ----------------
let methodDone = false;
function renderMethod() {
  if (methodDone) return; methodDone = true;
  const TY = { e: 'Estimated', c: 'Converted', a: 'Assumption', p: 'Preference' };
  $('#paramTable tbody').innerHTML = PARAMS.map(p => `<tr><td><b>${esc(p.name)}</b></td><td>${esc(p.value)}</td><td><span class="tag ${p.type}">${TY[p.type]}</span></td>
    <td>${p.ref ? `<a href="${REFS[p.ref].url}" target="_blank" rel="noopener">${esc(REFS[p.ref].cite)}</a>` : '—'}</td><td>${esc(p.loc)}</td><td>${esc(p.design)}${p.strength && p.strength !== '—' ? `<br><span class="m">${esc(p.strength)}</span>` : ''}</td><td>${esc(p.how)}</td></tr>`).join('');
  $('#refList').innerHTML = Object.values(REFS).sort((a, b) => a.full.localeCompare(b.full)).map(r => `<li>${esc(r.full)} <a href="${r.url}" target="_blank" rel="noopener">${esc(r.url.replace(/^https?:\/\//, ''))}</a></li>`).join('');
  $('#moneySrc tbody').innerHTML = MONEY_SOURCES.map(m => `<tr><td>${esc(m.what)}</td><td>${m.url ? `<a href="${m.url}" target="_blank" rel="noopener">${esc(m.src)}</a>` : esc(m.src)}</td></tr>`).join('');
  $('#cityTable tbody').innerHTML = T.CITY_KEYS.map(k => { const c = T.CITIES[k]; return `<tr><td>${esc(c.name)}</td><td class="num">${T.money(c.rent2, c.cur)}</td><td class="num">${c.rpp ? c.rpp.toFixed(1) : '—'}</td><td class="num">${Math.round(T.taxes(100000, k).rate * 1000) / 10}%</td></tr>`; }).join('');
}

// ---------------- events ----------------
document.addEventListener('input', e => {
  const t = e.target;
  if (t.matches('input[type=range]')) pctFill(t);
  if (t.dataset.p) {
    const p = t.dataset.p, v = readInput(t);
    if (p.startsWith('wi.')) { S.wi[p.slice(3)] = v; save(); }
    else set(p, v);
    const o = document.getElementById('o-' + p); if (o) o[t.dataset.f === 'w' ? 'innerHTML' : 'textContent'] = fmtFns[t.dataset.f || 'score'](v);
    if (t.dataset.f === 'w') t.setAttribute('aria-valuetext', `${v}, ${wWord(v)}`);
    if (t.dataset.struct) return; // handled on change
    if (p === 'you.wander' || p === 'you.lift') { renderMoodLight(); return; }
    if (p === 'you.pay') { const est = $('#stepPanel .est b'); if (est) est.textContent = mny(liv(S.you).tax.monthly, S.you); }
    if (current === 'model') renderModelOutputs();
    if (current === 'whatif') { renderWhatIfOut(); syncPresetChips(); }
    return;
  }
  if (t.dataset.cost) { // typed money value: switches that field from estimate to your number
    const [who, k] = t.dataset.cost.split('.'), j = who === 'you' ? S.you : S.careers[+who];
    j[k] = t.value === '' ? 0 : +t.value; j[k + 'Auto'] = false; save();
    const badge = t.parentElement.querySelector('.badge'); if (badge) badge.outerHTML = `<button type="button" class="linkbtn sm" data-auto="${who}.${k}">use estimate</button>`;
    if (who === 'you') renderModelOutputs(); else renderCareerOut();
    return;
  }
  if (t.dataset.c && !t.dataset.cstruct) {
    const [i, k] = t.dataset.c.split('.'); S.careers[+i][k] = t.type === 'text' ? t.value : (t.value === '' ? 0 : +t.value); save();
    const o = document.getElementById(`o-c${i}${k}`); if (o) o.textContent = fmtFns[t.dataset.f || 'score'](+t.value);
    if (k === 'pay') refreshCostFields(+i);
    renderCareerOut(); return;
  }
  if (t.dataset.acth) { S.you.acts[t.dataset.acth].h = +t.value; t.nextElementSibling.textContent = t.value + 'h'; save(); renderMoodLight(); return; }
  if (t.id === 'lifeBeta') { S.life.beta = +t.value; $('#o-lifeBeta').textContent = (+t.value).toFixed(2); save(); renderLifeOut(); return; }
  if (t.id === 'lifeH') { S.life.horizon = +t.value; $('#o-lifeH').textContent = t.value + ' yrs'; save(); renderPaths(); renderLifeOut(); return; }
  if (t.dataset.styrs) { const [pi, si] = t.dataset.styrs.split('.').map(Number); S.life.paths[pi].stages[si].years = Math.max(1, Math.min(40, +t.value || 1)); save(); renderLifeOut(); return; }
  if (t.dataset.pname) { S.life.paths[+t.dataset.pname].name = t.value; save(); renderLifeOut(); return; }
});
function refreshCostFields(i) { // keep estimate fields in step with pay without rebuilding the card (keeps focus)
  const j = S.careers[i], L = liv(j);
  for (const k of ['take', 'rent', 'other']) { const f = document.getElementById(`c${i}${k}`); if (f && j[k + 'Auto'] && document.activeElement !== f) f.value = Math.round(L[k]); }
}
function renderMoodLight() { const m = M.moodScore(S.you, ACTS); const n = document.querySelector('#moodBox .mood .n'); if (n) n.textContent = fmt(m.total); renderFreeCard(); }
function renderFreeCard() {
  const m = M.moodScore(S.you, ACTS), on = ACTS.filter(a => S.you.acts[a.key]?.on).length;
  $('#freeCard').innerHTML = `<p class="eyebrow">Your free time</p>${on ? `<p class="free-n"><b>${fmt(m.total)}</b> <span class="m">points of happiness in a typical waking hour, on a 0–100 scale</span></p><p class="m">Measured separately from your score (Bryson and MacKerron 2017). <button type="button" class="linkbtn" data-step="${stepOf('free')}" data-go>Change your free time</button></p>` : `<p class="m">You haven’t added any free time yet. <button type="button" class="linkbtn" data-step="${stepOf('free')}" data-go>Add it in the last step</button> to see how your hours outside work feel.</p>`}`;
}
// the score, part by part: subtotal for each part of life, with what lifts it and what pulls it down
const DOMAIN_LABEL = { Work: 'Work', Money: 'Money', Relationships: 'Relationships', Health: 'Health' };
function renderDomains(r) {
  const open = new Set([...document.querySelectorAll('#domains details[open]')].map(d => d.dataset.dom));
  $('#domains').innerHTML = DOMAINS.map(([d, keys]) => {
    const items = keys.map(k => [k, r.c[k] || 0]).filter(([, v]) => Math.abs(v) >= 0.005);
    const tot = items.reduce((a, [, v]) => a + v, 0);
    const up = items.filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]), dn = items.filter(([, v]) => v < 0).sort((a, b) => a[1] - b[1]);
    const li = ([k, v]) => `<li><span>${esc(NAMES[k])}</span><b>${fmt(v)}</b></li>`;
    return `<details class="card dom d-${d === 'Relationships' ? 'people' : d.toLowerCase()}" data-dom="${d}" ${open.has(d) ? 'open' : ''}>
      <summary><span class="dot"></span><span class="dname">${DOMAIN_LABEL[d]}</span><span class="dtot ${tot > 0.004 ? 'up' : tot < -0.004 ? 'dn' : ''}">${Math.abs(tot) < 0.005 ? 'no effect' : fmt(tot)}</span><span class="chev" aria-hidden="true"></span></summary>
      <div class="dbody"><div class="ud">
        <div><p class="udh">Lifting it</p>${up.length ? `<ul>${up.map(li).join('')}</ul>` : '<p class="m">Nothing here right now.</p>'}</div>
        <div><p class="udh">Pulling it down</p>${dn.length ? `<ul>${dn.map(li).join('')}</ul>` : '<p class="m">Nothing here right now.</p>'}</div>
      </div></div></details>`;
  }).join('');
}
function syncPresetChips() { document.querySelectorAll('[data-preset]').forEach(b => { const p = PRESETS.find(x => x.id === b.dataset.preset); b.setAttribute('aria-pressed', Object.entries(p.set(S.you)).every(([k, v]) => S.wi[k] === v)); }); }

document.addEventListener('change', e => {
  const t = e.target;
  if (t.dataset.p && t.dataset.struct) {
    const p = t.dataset.p, v = readInput(t);
    if (p.startsWith('wi.')) S.wi[p.slice(3)] = v; else set(p, v);
    if (p === 'you.city') { S.you.takeAuto = S.you.rentAuto = S.you.otherAuto = true; }
    if (p === 'you.share') S.you.rentAuto = true;
    save(); render(); return;
  }
  if (t.dataset.cstruct) {
    const [i, k] = t.dataset.c.split('.'), j = S.careers[+i];
    j[k] = t.type === 'checkbox' ? t.checked : t.value;
    if (k === 'city') { j.takeAuto = j.rentAuto = j.otherAuto = true; }
    if (k === 'share') j.rentAuto = true;
    S.openCard = +i; save(); renderCareers(); return;
  }
  if (t.dataset.act) { S.you.acts[t.dataset.act].on = t.checked; save(); renderMood(); return; }
  if (t.id === 'addAct' && t.value) { S.extraActs.push(t.value); S.you.acts[t.value].on = true; save(); renderMood(); return; }
  if (t.id === 'wiLink') { S.wiLink = t.checked; save(); renderWhatIfOut(); return; }
  if (t.id === 'lifeAdapt') { S.life.adapt = t.checked; save(); renderLifeOut(); return; }
  if (t.dataset.stsrc) { const [pi, si] = t.dataset.stsrc.split('.').map(Number); S.life.paths[pi].stages[si].src = t.value === 'you' ? 'you' : +t.value; save(); renderLifeOut(); return; }
  if (t.dataset.styrs) { renderPaths(); return; }
  if (t.dataset.c && t.type === 'text') { renderCareers(); }
  if (t.dataset.cost) { if (t.dataset.cost.startsWith('you')) renderSteps(); }
});

document.addEventListener('toggle', e => {
  const d = e.target;
  if (d.id === 'fullBreak' && d.open) renderBreakdown();
  if (d.dataset.card != null) { if (d.open) S.openCard = +d.dataset.card; else if (S.openCard === +d.dataset.card) S.openCard = null; }
}, true);

document.addEventListener('click', e => {
  // in-page links on the Method page (#m-…) scroll instead of being read as a route
  const ia = e.target.closest('a[href^="#m-"]');
  if (ia) { e.preventDefault(); const t = document.getElementById(ia.getAttribute('href').slice(1)); if (t) { t.scrollIntoView({ behavior: reduceMotion() ? 'auto' : 'smooth', block: 'start' }); t.setAttribute('tabindex', '-1'); t.focus({ preventScroll: true }); } return; }
  const b = e.target.closest('button'); if (!b) return;
  if (b.classList.contains('info')) { e.preventDefault(); const r = b.getBoundingClientRect(); showTip(esc(b.dataset.tip), r.left + r.width / 2, r.top); return; }
  if (b.dataset.step != null) {
    const to = +b.dataset.step; stepDir = Math.sign(to - S.step); S.step = to; save();
    if (b.dataset.go != null) { renderSteps(); document.querySelector('.builder').scrollIntoView({ behavior: reduceMotion() ? 'auto' : 'smooth', block: 'start' }); return; }
    renderSteps(); return;
  }
  if (b.id === 'nextStep') {
    if (S.step < STEPS.length - 1) { stepDir = 1; S.step++; save(); renderSteps(); document.querySelector('.builder').scrollIntoView({ behavior: reduceMotion() ? 'auto' : 'smooth', block: 'start' }); }
    else document.querySelector('#story').scrollIntoView({ behavior: reduceMotion() ? 'auto' : 'smooth', block: 'start' });
    return;
  }
  if (b.id === 'prevStep') { if (S.step > 0) { stepDir = -1; S.step--; save(); renderSteps(); } return; }
  if (b.id === 'resetW') { S.w = Object.fromEntries(M.WKEYS.map(k => [k, 5])); save(); renderModel(); return; }
  if (b.id === 'shareBtn') { share(b); return; }
  if (b.dataset.auto) {
    const [who, k] = b.dataset.auto.split('.'), j = who === 'you' ? S.you : S.careers[+who];
    j[k + 'Auto'] = true; save();
    if (who === 'you') { renderSteps(); renderModelOutputs(); } else { S.openCard = +who; renderCareers(); }
    return;
  }
  if (b.dataset.preset) {
    const p = PRESETS.find(x => x.id === b.dataset.preset), vals = p.set(S.you);
    const on = Object.entries(vals).every(([k, v]) => S.wi[k] === v);
    for (const [k, v] of Object.entries(vals)) { if (on) delete S.wi[k]; else S.wi[k] = v; }
    save(); renderWhatIf(); return;
  }
  if (b.id === 'wiReset') { S.wi = {}; S.wiLink = false; save(); renderWhatIf(); return; }
  if (b.dataset.ctab) { S.ctab = b.dataset.ctab; save(); renderCompare(); return; }
  if (b.dataset.add) {
    if (S.careers.length >= 4) return;
    const used = S.careers.map(c => c.color), color = [0, 1, 2, 3].find(c => !used.includes(c));
    S.careers.push({ ...clone(CAREER_PRESETS[b.dataset.add]), preset: b.dataset.add, color }); S.openCard = S.careers.length - 1; save(); renderCareers(); return;
  }
  if (b.dataset.rm != null) {
    const i = +b.dataset.rm; S.careers.splice(i, 1); S.openCard = null;
    S.life.paths.forEach(p => p.stages.forEach(s => { if (s.src !== 'you') { if (s.src === i) s.src = 'you'; else if (s.src > i) s.src--; } }));
    save(); renderCareers(); return;
  }
  if (b.dataset.beta) { const m = b.dataset.beta; S.life.mode = m; if (m === 'class') S.life.beta = 0.97; if (m === 'benjamin') S.life.beta = 0.91; save(); renderLife(); return; }
  if (b.dataset.stadd != null) { const p = S.life.paths[+b.dataset.stadd]; const last = p.stages[p.stages.length - 1]; p.stages.splice(p.stages.length - 1, 0, { src: last.src, years: 2 }); save(); renderLife(); return; }
  if (b.dataset.strm) { const [pi, si] = b.dataset.strm.split('.').map(Number); S.life.paths[pi].stages.splice(si, 1); save(); renderLife(); return; }
  if (b.id === 'clearData') { try { localStorage.removeItem(KEY); } catch { /* ignore */ } S = defaults(); b.textContent = 'cleared'; return; }
});
// info buttons and money-bar segments: tooltip on hover and keyboard focus
const tipFor = n => n.closest('.info, .flow i');
document.addEventListener('pointerover', e => { const n = tipFor(e.target); if (n) { const r = n.getBoundingClientRect(); showTip(n.classList.contains('info') ? esc(n.dataset.tip) : n.dataset.tip, r.left + r.width / 2, r.top); } });
document.addEventListener('pointerout', e => { if (tipFor(e.target)) hideTip(); });
document.addEventListener('focusin', e => { if (e.target.classList?.contains('info')) { const r = e.target.getBoundingClientRect(); showTip(esc(e.target.dataset.tip), r.left + r.width / 2, r.top); } });
document.addEventListener('focusout', e => { if (e.target.classList?.contains('info')) hideTip(); });
addEventListener('scroll', hideTip, { passive: true });

document.addEventListener('submit', e => {
  if (e.target.id !== 'addOwn') return;
  e.preventDefault();
  const name = $('#ownName').value.trim();
  if (!name || S.careers.length >= 4) { $('#ownName').focus(); return; }
  const used = S.careers.map(c => c.color), color = [0, 1, 2, 3].find(c => !used.includes(c));
  S.careers.push({ ...clone(CAREER_PRESETS.custom), name, preset: 'custom', color, city: S.you.city });
  S.openCard = S.careers.length - 1; save(); $('#ownName').value = ''; renderCareers();
  document.querySelector(`[data-card="${S.openCard}"]`)?.scrollIntoView({ behavior: reduceMotion() ? 'auto' : 'smooth', block: 'center' });
});

async function share(btn) {
  const r = yScore(), lv = levers(S.you, S.w)[0];
  const url = location.origin + location.pathname;
  const txt = `I tried How to Be Happy, a model built from happiness research. My score: ${r.score.toFixed(1)}/10 (average 7.16).${lv ? ` The change that would help most: ${lv.label.toLowerCase()}.` : ''} Try it: ${url}`;
  try { await navigator.clipboard.writeText(txt); btn.innerHTML = `${faceSVG(10, 'tiny')} Copied`; }
  catch { window.prompt('Copy this summary:', txt); }
  setTimeout(() => { btn.textContent = 'Copy a summary'; }, 2200);
}

// header shadow + mobile pill
addEventListener('scroll', () => $('#top').classList.toggle('scrolled', scrollY > 8), { passive: true });
if ('IntersectionObserver' in window) {
  new IntersectionObserver(es => es.forEach(en => $('#pill').classList.toggle('hide', en.isIntersecting)), { threshold: 0.2 }).observe($('#scoreCard'));
  new IntersectionObserver(es => es.forEach(en => $('#wiPill').classList.toggle('hide', en.isIntersecting)), { threshold: 0.2 }).observe($('#wiOut'));
}
let rzT, lastW = innerWidth;
addEventListener('resize', () => { clearTimeout(rzT); rzT = setTimeout(() => { if (Math.abs(innerWidth - lastW) > 40) { lastW = innerWidth; if (current === 'home') homeDone = false; render(); } }, 200); });
addEventListener('hashchange', route);
route();

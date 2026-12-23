import * as M from './model.js';
import { REFS, PARAMS, NAMES, WLABEL, JOBQ, CAREER_PRESETS, DEFAULT_YOU, ACTS, TOP_ACTS, PARTNER_OPTS, KID_OPTS, HEALTH_OPTS } from './data.js';
import { histogram, waterfall, hbars, lines, weightStrip, tween, fmt } from './charts.js';

// ---------------- state ----------------
const KEY = 'how-to-be-happy-v1';
const clone = o => JSON.parse(JSON.stringify(o));
const COLORS = ['var(--s1)', 'var(--s2)', 'var(--s3)', 'var(--s4)'];
const HEX = ['#2a6fdb', '#ee6b2d', '#0ea585', '#d99a00'];
const COUPLED = ['married', 'together', 'dating'];

function defaults() {
  const you = clone(DEFAULT_YOU);
  you.acts = Object.fromEntries(ACTS.map(a => [a.key, { on: false, h: a.h }]));
  const careers = ['ib', 'st', 'tech'].map((k, i) => ({ ...clone(CAREER_PRESETS[k]), preset: k, color: i }));
  return {
    v: 1, step: 0, you, w: Object.fromEntries(M.WKEYS.map(k => [k, 5])),
    careers, sameCity: true, city: { rent: 3500, other: 2000 },
    wi: {}, wiLink: false, extraActs: [],
    life: { beta: 0.97, mode: 'class', adapt: false, horizon: 30,
      paths: [{ name: 'Banking, then tech', stages: [{ src: 0, years: 3 }, { src: 2, years: 27 }] },
              { name: 'Sales and trading', stages: [{ src: 1, years: 30 }] }] },
  };
}
function load() {
  const d = defaults();
  try {
    const s = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (!s || s.v !== 1) return d;
    s.you = Object.assign(d.you, s.you); s.you.acts = Object.assign(d.you.acts, s.you.acts || {});
    s.w = Object.assign(d.w, s.w);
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
const money = v => (v < 0 ? '−$' : '$') + Math.round(Math.abs(v)).toLocaleString('en-US');
const list = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
const get = path => path.split('.').reduce((o, k) => o?.[k], S);
function set(path, val) {
  const ks = path.split('.'); let o = S;
  for (let i = 0; i < ks.length - 1; i++) o = o[ks[i]];
  o[ks[ks.length - 1]] = val; save();
}
const yScore = (y = S.you, w = S.w) => M.scoreYear(y, y, w);
const living = job => (S.sameCity ? S.city : job);
const cScore = (job, w = S.w) => M.careerScore(S.you, job, w, living(job));
const pctFill = inp => { const min = +inp.min, max = +inp.max; inp.style.setProperty('--p', ((+inp.value - min) / (max - min) * 100) + '%'); };

// form builders (data-p binds an input to a state path)
const fmtFns = { score: v => `${v}/10`, hrs: v => `${v} hrs`, min: v => `${v} min`, w: v => (+v === 5 ? '5 · avg' : String(v)), pct: v => `${v > 0 ? '+' : ''}${v}%`, dh: v => `${v > 0 ? '+' : ''}${v} hrs` };
function slider(p, label, lo, hi, { min = 1, max = 10, step = 1, f = 'score', help = '', value } = {}) {
  const v = value ?? get(p);
  return `<div class="q"><div class="qh"><label for="${p}">${label}</label><output class="val" id="o-${p}" data-f="${f}">${esc(fmtFns[f](v))}</output></div>
  <input type="range" id="${p}" data-p="${p}" data-f="${f}" min="${min}" max="${max}" step="${step}" value="${esc(v)}" aria-describedby="o-${p}">
  <div class="ends"><span>${lo}</span><span>${hi}</span></div>${help ? `<p class="help">${help}</p>` : ''}</div>`;
}
const moneyIn = (p, label, help = '') => `<div class="q"><label class="qlab" for="${p}">${label}</label><div class="field" style="margin-top:8px"><span>$</span><input type="number" inputmode="numeric" min="0" step="1000" id="${p}" data-p="${p}" value="${esc(get(p))}"></div>${help ? `<p class="help">${help}</p>` : ''}</div>`;
const sel = (p, label, opts, help = '') => `<div class="q"><label class="qlab" for="${p}">${label}</label><select id="${p}" data-p="${p}" data-struct style="margin-top:8px">${opts.map(([a, b]) => `<option value="${a}" ${a === get(p) ? 'selected' : ''}>${b}</option>`).join('')}</select>${help ? `<p class="help">${help}</p>` : ''}</div>`;
const tog = (p, label) => `<label class="tog"><input type="checkbox" id="${p}" data-p="${p}" data-struct ${get(p) ? 'checked' : ''}> ${label}</label>`;

function readInput(t) {
  if (t.type === 'checkbox') return t.checked;
  if (t.type === 'range' || t.type === 'number') return t.value === '' ? 0 : +t.value;
  return t.value;
}

// ---------------- routing ----------------
const VIEWS = ['home', 'model', 'whatif', 'careers', 'lifetime', 'method'];
let current = null;
function route() {
  const v = (location.hash.match(/^#\/(\w+)/) || [])[1];
  const view = VIEWS.includes(v) ? v : 'home';
  if (view !== current) {
    VIEWS.forEach(k => { $('#v-' + k).hidden = k !== view; });
    document.querySelectorAll('.nav a').forEach(a => { const on = a.dataset.v === view; a.classList.toggle('on', on); on ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'); });
    current = view;
    window.scrollTo(0, 0);
    document.title = { home: 'How to Be Happy — an economic model of life satisfaction', model: 'Your model · How to Be Happy', whatif: 'What if? · How to Be Happy', careers: 'Compare careers · How to Be Happy', lifetime: 'Lifetime · How to Be Happy', method: 'Method · How to Be Happy' }[view];
  }
  render();
}
function render() {
  ({ home: renderHome, model: renderModel, whatif: renderWhatIf, careers: renderCareers, lifetime: renderLife, method: renderMethod })[current]();
}

// ---------------- home ----------------
let homeDone = false;
function renderHome() {
  if (homeDone) return; homeDone = true;
  histogram($('#heroHist'), M.SOEP_DIST, { animate: true, height: 230 });
  document.querySelectorAll('.facts dt[data-count]').forEach(dt => {
    const to = +dt.dataset.count, short = dt.dataset.short;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const t0 = performance.now();
    const step = now => {
      const k = Math.min(1, (now - t0) / 1400), e = 1 - Math.pow(1 - k, 3), v = to * e;
      dt.textContent = short && k === 1 ? short : short ? (v / 1e6).toFixed(1) + 'M' : Math.round(v).toLocaleString('en-US');
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  });
}

// ---------------- model ----------------
const STEPS = [
  { id: 'work', title: 'Work' }, { id: 'money', title: 'Money' }, { id: 'people', title: 'People' },
  { id: 'health', title: 'Health' }, { id: 'weights', title: 'What matters' }];
function stepHTML(id) {
  const y = S.you;
  if (id === 'work') {
    const core = JOBQ.slice(0, 6), more = JOBQ.slice(6);
    return `<h3>Your work</h3><p class="intro">Answer for your current or next job. Pay works in percentages: a 10% raise counts the same at any salary.</p>
      ${tog('you.unemp', 'I’m not working right now')}
      ${y.unemp ? `<p class="help">Unemployment is one of the largest effects in the research: about −1.01 points (Stutzer and Frey 2006), and people don’t adapt to it (Clark et al. 2008).</p>` : `
      ${moneyIn('you.pay', 'Pay before tax, per year', 'Your household income if you share costs with a partner.')}
      <div class="grid2">${slider('you.hours', 'Hours you work a week', '0', '100', { min: 0, max: 100, f: 'hrs' })}
      ${slider('you.want', 'Hours you’d like to work', '0', '100', { min: 0, max: 100, f: 'hrs' })}</div>
      ${slider('you.commute', 'Commute, one way', '0 min', '2 hours', { min: 0, max: 120, step: 5, f: 'min' })}
      ${core.map(([k, q, lo, hi]) => slider('you.' + k, q, lo, hi)).join('')}
      <details class="more"><summary>More about the job</summary>${more.map(([k, q, lo, hi]) => slider('you.' + k, q, lo, hi)).join('')}</details>`}`;
  }
  if (id === 'money') return `<h3>Your money</h3><p class="intro">Cash on hand predicts life satisfaction better than income does, because it takes away money worries (Ruberton et al. 2016).</p>
      ${slider('you.stress', 'How stressed are you about money?', 'Not at all', 'Very')}
      ${moneyIn('you.cash', 'Cash in the bank', 'Checking and savings. Used for the “surprise $500 bill” check and, on the careers tab, for how a year of savings changes your money worries.')}
      ${moneyIn('you.invest', 'Investments, not counting retirement accounts')}
      ${slider('you.buytime', 'How much do you pay for things that save time? Cleaners, takeout, delivery.', 'Never', 'All the time')}`;
  if (id === 'people') return `<h3>Your people</h3><p class="intro">Marriage adds about 0.3 points, and almost twice as much when your partner is your best friend (Stutzer and Frey 2006; Grover and Helliwell 2014).</p>
      ${sel('you.partner', 'Relationship', PARTNER_OPTS)}
      ${COUPLED.includes(y.partner) ? slider('you.bf', 'Is your partner your best friend?', 'Not really', 'Completely') : ''}
      ${slider('you.friends', 'How connected do you feel to friends and family?', 'Not at all', 'Very', { help: 'Used for the “your people” floor check. The studies here don’t give friendship its own life-satisfaction number; time with friends shows up in your free-time mood instead.' })}
      ${sel('you.kids', 'Your first child', KID_OPTS, 'Life satisfaction rises before and around a first birth, then returns close to where it was (Myrskylä and Margolis 2014).')}`;
  if (id === 'health') return `<h3>Your mental and physical health</h3><p class="intro">Diagnosed mental illness explains more of the difference in life satisfaction between people than income does (Clark et al. 2017). Your answers set how much of that effect applies now; it never exceeds the study’s −0.91.</p>
      ${sel('you.health', 'Any long-term health condition or disability?', HEALTH_OPTS)}
      ${slider('you.anx', 'How often do you feel anxious or on edge?', 'Never', 'Nearly always')}
      ${slider('you.sad', 'How often do you feel down or hopeless?', 'Never', 'Nearly always')}
      ${slider('you.interf', 'How much do these feelings get in the way of daily life?', 'Not at all', 'A lot')}
      <p class="help">If you’re struggling, talk to someone you trust or a professional. In the U.S. and Canada you can call or text 988.</p>`;
  return `<h3>What matters to you</h3><p class="intro">This is what makes the model yours. A 5 counts a factor the way the average person in the research does. Turn it up to count it more, or down to 0 to leave it out.</p>
      ${M.WKEYS.map(k => `<div class="wrow"><label for="w.${k}">${WLABEL[k]}</label><input type="range" id="w.${k}" data-p="w.${k}" data-f="w" min="0" max="10" step="1" value="${S.w[k]}"><output id="o-w.${k}" data-f="w">${fmtFns.w(S.w[k])}</output></div>`).join('')}
      <p class="help">The floor (a job, a partner, money worries, mental health) and physical health aren’t weighted: they affect everyone.</p>
      <button class="btn small ghost" type="button" id="resetW" style="margin-top:14px">Reset to the research average</button>`;
}
function renderSteps() {
  $('#steps').innerHTML = STEPS.map((s, i) => `<li><button type="button" role="tab" id="tab-${s.id}" aria-selected="${i === S.step}" aria-controls="stepPanel" class="${i < S.step ? 'done' : ''}" data-step="${i}"><span class="n">${i + 1}</span>${s.title}</button></li>`).join('');
  $('#stepPanel').innerHTML = stepHTML(STEPS[S.step].id);
  $('#stepPanel').setAttribute('aria-labelledby', 'tab-' + STEPS[S.step].id);
  $('#stepPanel').querySelectorAll('input[type=range]').forEach(pctFill);
  $('#prevStep').disabled = S.step === 0;
  $('#nextStep').textContent = S.step === STEPS.length - 1 ? 'See what drives it ↓' : 'Next →';
}
function renderModel() { renderSteps(); renderModelOutputs(); }

function levers(y, w) {
  const base = yScore(y, w).raw, out = [];
  const tryL = (label, mod) => { const y2 = { ...y, ...mod }; const d = yScore(y2, w).raw - base; if (d > 0.004) out.push({ label, d }); };
  if (!y.unemp) {
    if (+y.hours > +y.want && +y.hours >= 35) tryL(`Work the ${y.want} hours you want`, { hours: +y.want });
    tryL('A 10% raise', { pay: +y.pay * 1.1 });
    if (+y.commute > 0) tryL(`A commute ${Math.min(15, +y.commute)} min shorter each way`, { commute: Math.max(0, +y.commute - 15) });
    [['tired', 'Less tired after work'], ['family', 'Work takes less time from your people'], ['worry', 'Less worrying about work'], ['boss', 'Fewer last-minute schedule changes'], ['safety', 'Less physical risk']]
      .forEach(([k, l]) => tryL(l, { [k]: Math.max(1, +y[k] - 2) }));
    [['cowork', 'More supportive coworkers'], ['secure', 'More job security'], ['growth', 'More variety and learning'], ['promo', 'Better promotion chances'], ['control', 'More control over your work'], ['wfh', 'More working from home']]
      .forEach(([k, l]) => tryL(l, { [k]: Math.min(10, +y[k] + 2) }));
  } else tryL('Find work', { unemp: false });
  tryL('Less stress about money', { stress: Math.max(1, +y.stress - 2) });
  tryL('More paid-for help (cleaner, delivery)', { buytime: Math.min(10, +y.buytime + 2) });
  if (COUPLED.includes(y.partner)) tryL('Feel closer to your partner', { bf: Math.min(10, +y.bf + 2) });
  if (M.strain(y) > 0) tryL('Anxiety and low mood ease a little', { anx: Math.max(1, +y.anx - 2), sad: Math.max(1, +y.sad - 2), interf: Math.max(1, +y.interf - 2) });
  return out.sort((a, b) => b.d - a.d);
}
const payEquiv = (d, w = S.w) => {
  const wi = (+w.income) / 5;
  if (wi <= 0) return 'no pay raise could match it at your pay weight';
  const x = Math.exp(d / (M.P.inc * wi)) - 1;
  return x > 10 ? 'more than a 1,000% raise' : `like a ${Math.round(x * 100)}% raise`;
};

function renderModelOutputs() {
  const y = S.you, r = yScore();
  tween($('#score'), r.score);
  $('#pillScore').textContent = r.score.toFixed(1);
  const diff = r.score - M.BASE;
  $('#scoreDelta').innerHTML = Math.abs(diff) < 0.05 ? 'Right at the average person’s 7.16' : `<b class="${diff > 0 ? 'up' : 'dn'}">${fmt(diff)}</b> vs. the average person’s 7.16`;
  histogram($('#scoreHist'), M.SOEP_DIST, { mark: r.score, markLabel: 'You', height: 160 });
  $('#scorePct').textContent = `A score of ${r.score.toFixed(1)} would sit above about ${Math.round(M.percentile(r.score) * 100)}% of the German panel’s answers.`;
  $('#floor').innerHTML = M.floorChecks(y).map(([l, ok]) => `<li class="${ok ? '' : 'no'}">${l}</li>`).join('');
  const e = Object.entries(r.c).filter(([, v]) => Math.abs(v) >= 0.02);
  const up = e.filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]).slice(0, 2), dn = e.filter(([, v]) => v < 0).sort((a, b) => a[1] - b[1]).slice(0, 2);
  $('#scoreSay').innerHTML = (up.length ? `Lifting you most: <b class="up">${list(up.map(([k, v]) => `${NAMES[k].toLowerCase()} (${fmt(v)})`))}</b>. ` : '')
    + (dn.length ? `Pulling you down most: <b class="dn">${list(dn.map(([k, v]) => `${NAMES[k].toLowerCase()} (${fmt(v)})`))}</b>.` : '');

  waterfall($('#waterfall'), M.BASE, Object.entries(r.c), r.score, { names: NAMES });
  const rows = Object.entries(r.c).filter(([, v]) => Math.abs(v) >= 0.005).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1]));
  $('#wfTable').innerHTML = `<div class="tablewrap"><table><thead><tr><th>Factor</th><th class="num">Points</th></tr></thead><tbody><tr><td>Average person (start)</td><td class="num">${M.BASE.toFixed(2)}</td></tr>${rows.map(([k, v]) => `<tr><td>${NAMES[k]}</td><td class="num">${fmt(v)}</td></tr>`).join('')}<tr><th>Your score</th><th class="num">${r.score.toFixed(2)}</th></tr></tbody></table></div>`;

  const lv = levers(y, S.w).slice(0, 7);
  if (lv.length) hbars($('#levers'), lv.map(l => ({ label: l.label, value: l.d, html: `<b>${esc(l.label)}</b><br>${fmt(l.d)} points<br><span class="m">${payEquiv(l.d)}</span>` })), { labelW: 270, width: 500 });
  else $('#levers').innerHTML = '<p class="note">Nothing in reach would raise your score by much. That usually means your answers are already near the top of each scale.</p>';

  // insights
  const ins = [];
  const pct = Math.round(M.percentile(r.score) * 100);
  ins.push(`Your modelled life satisfaction is <b>${r.score.toFixed(1)} out of 10</b>, ${Math.abs(diff) < 0.05 ? 'right at' : `${Math.abs(diff).toFixed(2)} points ${diff > 0 ? 'above' : 'below'}`} the average person. In the German panel, about ${pct}% of answers are lower.`);
  if (lv[0]) { const pe = payEquiv(lv[0].d); ins.push(`Your best lever is <b>${lv[0].label.toLowerCase()}</b> (${fmt(lv[0].d)}). ${pe.startsWith('like') ? `For you, that is worth about the same as ${pe.replace('like a ', 'a ')}.` : `With pay weighted at 0, ${pe}.`}`); }
  if (!y.unemp && +y.hours > +y.want && r.c.hours < 0) ins.push(`Working ${y.hours} hours when you’d like ${y.want} costs you <b>${fmt(r.c.hours)}</b>. The research finds hours themselves don’t matter; working more than you want does (Wooden, Warren and Drago 2009).`);
  const wi = +S.w.income / 5;
  if (!y.unemp && wi > 0) ins.push(`Doubling your pay would add <b>${fmt(M.P.inc * Math.log(2) * wi)}</b>. Getting your money stress from ${y.stress} down to 1 would add <b>${fmt(M.P.fin * 8 * (r01(y.stress)))}</b>.`);
  const avgW = yScore(y, Object.fromEntries(M.WKEYS.map(k => [k, 5]))).score;
  if (Math.abs(avgW - r.score) >= 0.01) ins.push(`Your priorities move your score by <b>${fmt(r.score - avgW)}</b> compared with weighting everything like the average person (${avgW.toFixed(2)}).`);
  $('#insights').innerHTML = ins.map(s => `<p>${s}</p>`).join('');
  renderMood();
}
const r01 = M.r01;

function renderMood() {
  const y = S.you;
  const shown = ACTS.filter(a => TOP_ACTS.includes(a.key) || S.extraActs.includes(a.key));
  const rest = ACTS.filter(a => !shown.includes(a));
  const m = M.moodScore(y, ACTS);
  $('#moodBox').innerHTML = `<div class="mood"><span class="n">${fmt(m.total)}</span><span class="m">points in a typical waking hour</span></div>
    <div class="acts">${shown.map(a => {
      const s = y.acts[a.key];
      return `<div class="act"><input type="checkbox" id="act-${a.key}" data-act="${a.key}" ${s.on ? 'checked' : ''} aria-label="${esc(a.label)}"><label for="act-${a.key}">${esc(a.label)} <span class="m">${a.effect == null ? 'you rate it' : '+' + a.effect.toFixed(2)}</span></label>
        <input type="range" min="0" max="30" step="0.5" value="${s.h}" data-acth="${a.key}" aria-label="Hours a week: ${esc(a.label)}"><output>${s.h}h</output></div>`;
    }).join('')}</div>
    ${rest.length ? `<div class="q"><label class="qlab" for="addAct">Add another activity</label><select id="addAct" style="margin-top:8px"><option value="">Choose…</option>${rest.map(a => `<option value="${a.key}">${esc(a.label)}</option>`).join('')}</select></div>` : ''}
    ${S.extraActs.includes('other') ? slider('you.lift', 'How good is your “something else”?', 'Not at all', 'As good as a concert') : ''}
    ${slider('you.wander', 'How often is your mind somewhere other than what you’re doing?', 'Rarely', 'Almost always', { help: 'People’s minds wander 46.9% of the time, and they’re less happy when it does (Killingsworth and Gilbert 2010).' })}`;
  $('#moodBox').querySelectorAll('input[type=range]').forEach(pctFill);
}

// ---------------- what if ----------------
const PRESETS = [
  { id: 'lesswork', label: 'Earn 20% less, work 15 fewer hours', set: () => ({ payPct: -20, hoursDelta: -15 }) },
  { id: 'nocommute', label: 'No commute', set: () => ({ commute: 0 }) },
  { id: 'people', label: 'More time with your partner and friends', set: y => ({ family: Math.max(1, +y.family - 3) }) },
  { id: 'rested', label: 'Less tired after work', set: y => ({ tired: Math.max(1, +y.tired - 3) }) },
  { id: 'cushion', label: 'Build a cash cushion', set: y => ({ stress: Math.max(1, +y.stress - 3) }) },
  { id: 'outsource', label: 'Pay for time-saving help', set: y => ({ buytime: Math.min(10, +y.buytime + 4) }) },
  { id: 'married', label: 'Get married', set: () => ({ partner: 'married' }) },
  { id: 'double', label: 'Double your pay', set: () => ({ payPct: 100 }) },
];
function applyWI(y, wi, link) {
  const z = { ...y };
  if (wi.payPct != null) z.pay = +y.pay * (1 + wi.payPct / 100);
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
    <p class="lever-h">Work and pay</p>
    ${y.unemp ? '<p class="help">You said you’re not working right now, so job changes have no effect. Change that in <a href="#/model">Your model</a>.</p>' : ''}
    ${slider('wi.payPct', `Pay change <span class="m">from ${money(+y.pay)}</span>`, '−60%', '+100%', { min: -60, max: 100, step: 5, f: 'pct', value: val('payPct', 0) })}
    ${slider('wi.hoursDelta', `Hours a week <span class="m">you work ${y.hours}, want ${y.want}</span>`, '−40', '+30', { min: -40, max: 30, f: 'dh', value: val('hoursDelta', 0) })}
    <label class="tog"><input type="checkbox" id="wiLink" ${S.wiLink ? 'checked' : ''}> Assume fewer hours also means less tired and more time with people <span class="m">(1 point each per 10 hours cut; my assumption, not a study’s)</span></label>
    ${slider('wi.commute', 'Commute, one way', '0 min', '2 hours', { min: 0, max: 120, step: 5, f: 'min', value: val('commute', +y.commute) })}
    ${slider('wi.tired', 'Tired after work', 'Never', 'Every day', { value: val('tired', +y.tired) })}
    ${slider('wi.family', 'Work takes time from partner, family, friends', 'Never', 'Always', { value: val('family', +y.family) })}
    ${slider('wi.worry', 'Worrying about work when off', 'Never', 'Always', { value: val('worry', +y.worry) })}
    ${slider('wi.cowork', 'Supportive coworkers', 'Not at all', 'Very', { value: val('cowork', +y.cowork) })}
    ${slider('wi.wfh', 'Working from home', 'Never', 'Whenever I want', { value: val('wfh', +y.wfh) })}
    <p class="lever-h">Money and people</p>
    ${slider('wi.stress', 'Stress about money', 'Not at all', 'Very', { value: val('stress', +y.stress) })}
    ${slider('wi.buytime', 'Paying for time-saving help', 'Never', 'All the time', { value: val('buytime', +y.buytime) })}
    <div class="q"><label class="qlab" for="wi.partner">Relationship</label><select id="wi.partner" data-p="wi.partner" data-struct style="margin-top:8px">${PARTNER_OPTS.map(([a, b]) => `<option value="${a}" ${a === val('partner', y.partner) ? 'selected' : ''}>${b}</option>`).join('')}</select></div>
    ${coupled ? slider('wi.bf', 'Partner is your best friend', 'Not really', 'Completely', { value: val('bf', +y.bf) }) : ''}`;
  $('#wiControls').querySelectorAll('input[type=range]').forEach(pctFill);
  renderWhatIfOut();
}
function renderWhatIfOut() {
  const y = S.you, z = applyWI(y, S.wi, S.wiLink);
  const a = yScore(y), b = yScore(z), d = b.score - a.score;
  $('#wiNow').textContent = a.score.toFixed(2);
  tween($('#wiThen'), b.score, { digits: 2 });
  const dEl = $('#wiDelta');
  dEl.className = 'wi-delta ' + (d > 0.004 ? 'pos' : d < -0.004 ? 'neg' : '');
  dEl.textContent = Math.abs(d) < 0.005 ? 'No change yet: pick a scenario or move a dial.' : `${fmt(d)} points of life satisfaction`;
  $('#wiPillScore').textContent = `${b.score.toFixed(2)}  (${fmt(d)})`;
  const ch = Object.keys(b.c).map(k => [k, b.c[k] - a.c[k]]).filter(([, v]) => Math.abs(v) >= 0.005).sort((p, q) => Math.abs(q[1]) - Math.abs(p[1]));
  if (ch.length) hbars($('#wiBars'), ch.map(([k, v]) => ({ label: NAMES[k], value: v })), { labelW: 170, width: 400 });
  else $('#wiBars').innerHTML = '';
  const notes = [];
  const wi = S.wi;
  if (wi.hoursDelta && !y.unemp) {
    const band = h => (h > +y.want ? (M.P.overBand.find(([t]) => h >= t) || [0, 0])[1] : 0);
    if (band(+y.hours) === band(z.hours)) notes.push(`Your hours stay in the same band (${z.hours > +y.want ? 'still more than you want' : 'at or under what you want'}), so the hours alone change nothing. The research finds that hours don’t matter by themselves; working more than you want does (Wooden, Warren and Drago 2009).`);
    else notes.push(`Working more than you want costs −0.13 at 35–40 hours, −0.16 at 41–49 and −0.21 at 50+ (Wooden, Warren and Drago 2009). Under 35 hours isn’t estimated.`);
  }
  if (wi.payPct) notes.push(`Pay counts in percentages: a ${Math.abs(wi.payPct)}% ${wi.payPct < 0 ? 'cut' : 'raise'} moves your score the same amount at any salary (0.323 per log point, Stutzer and Frey 2006).`);
  if (wi.commute != null && wi.commute !== +y.commute) notes.push('Each minute of daily commuting is worth about −0.002 points, from comparing lottery wins with commuting studies (Lindqvist et al. 2020, §5.3).');
  if (wi.partner && wi.partner !== y.partner) notes.push('Part of the marriage effect is selection: happier people are more likely to marry. Stutzer and Frey find about 0.31 remains when following the same people.');
  if (S.wiLink && (wi.hoursDelta || 0) < 0) notes.push('Your linked assumption is on: tiredness and time taken from people fall with the hours you cut.');
  notes.push('These are average effects from studies of other people, not a forecast for you.');
  $('#wiNotes').innerHTML = notes.map(n => `<p>${n}</p>`).join('');
}

// ---------------- careers ----------------
function careerResults() { return S.careers.map(j => cScore(j)); }
function renderCareers() {
  const n = S.careers.length;
  $('#carAdd').innerHTML = Object.entries(CAREER_PRESETS).map(([k, p]) => `<button type="button" class="chip" data-add="${k}" ${n >= 4 ? 'disabled' : ''}>+ ${p.name}</button>`).join('') + (n >= 4 ? '<span class="m" style="align-self:center">Up to four at a time.</span>' : '');
  $('#sameCity').checked = S.sameCity;
  $('#carCards').innerHTML = S.careers.map((j, i) => `<div class="ccard" style="--c:${COLORS[j.color]}">
    <div class="head"><input type="text" value="${esc(j.name)}" data-c="${i}.name" aria-label="Career name"><button class="rm" type="button" data-rm="${i}" ${n <= 1 ? 'hidden' : ''} aria-label="Remove ${esc(j.name)}">×</button></div>
    <div class="grid2">
      <div class="q"><label class="qlab" for="c${i}pay">Pay before tax, per year</label><div class="field" style="margin-top:8px"><span>$</span><input id="c${i}pay" type="number" inputmode="numeric" min="0" step="5000" value="${j.pay}" data-c="${i}.pay"></div></div>
      <div class="q"><label class="qlab" for="c${i}take">Take-home pay, per month</label><div class="field" style="margin-top:8px"><span>$</span><input id="c${i}take" type="number" inputmode="numeric" min="0" step="100" value="${j.take}" data-c="${i}.take"></div></div>
    </div>
    ${cSlider(i, 'hours', 'Hours a week', 0, 100, 1, 'hrs', '0', '100')}
    ${cSlider(i, 'commute', 'Commute, one way', 0, 120, 5, 'min', '0 min', '2 hours')}
    ${S.sameCity ? '' : `<div class="grid2"><div class="q"><label class="qlab" for="c${i}rent">Rent per month</label><div class="field" style="margin-top:8px"><span>$</span><input id="c${i}rent" type="number" min="0" step="100" value="${j.rent}" data-c="${i}.rent"></div></div><div class="q"><label class="qlab" for="c${i}oth">Other costs per month</label><div class="field" style="margin-top:8px"><span>$</span><input id="c${i}oth" type="number" min="0" step="100" value="${j.other}" data-c="${i}.other"></div></div></div>`}
    <details class="more"><summary>Job conditions</summary>${JOBQ.map(([k, q, lo, hi]) => cSlider(i, k, q, 1, 10, 1, 'score', lo, hi)).join('')}
    <p class="help">Prestige isn’t scored: it drives choices but not expected happiness (Benjamin et al. 2014).</p></details>
  </div>`).join('') + (S.sameCity ? `<div class="ccard" style="--c:var(--line2)"><div class="head"><b>Living costs, every career</b></div>
    <div class="q"><label class="qlab" for="cityRent">Rent per month</label><div class="field" style="margin-top:8px"><span>$</span><input id="cityRent" type="number" min="0" step="100" value="${S.city.rent}" data-city="rent"></div></div>
    <div class="q"><label class="qlab" for="cityOther">Other costs per month</label><div class="field" style="margin-top:8px"><span>$</span><input id="cityOther" type="number" min="0" step="100" value="${S.city.other}" data-city="other"></div></div>
    <p class="help">Take-home pay minus these costs is what you save. A year of savings is added to your cash, which lowers money worries (Ruberton et al. 2016).</p></div>` : '');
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
  $('#carRes').innerHTML = R.map((r, i) => {
    const rank = order.indexOf(i);
    return `<div class="cres ${rank === 0 && C.length > 1 ? 'top' : ''}" style="--c:${COLORS[C[i].color]}">
      <div class="rank">${C.length < 2 ? 'Your option' : rank === 0 ? 'Highest for your priorities' : `#${rank + 1} for your priorities`}</div>
      <div class="nm"><span>${esc(C[i].name || 'Career ' + (i + 1))}</span></div>
      <div class="sc" data-v="${r.score}">${r.score.toFixed(2)}</div>
      <div class="meta">out of 10 · saves ${money(r.save)} a month</div>
      <div class="meter"><i style="width:${r.score * 10}%"></i></div></div>`;
  }).join('');
  if (C.length < 2) { $('#carDiff').innerHTML = $('#carFlip').innerHTML = '<p class="note">Add a second career to compare.</p>'; $('#carDiffSub').textContent = ''; }
  else {
    const [a, b] = order, A = C[a], B = C[b];
    const items = Object.keys(R[a].c).map(k => [k, R[a].c[k] - R[b].c[k]]).filter(([, v]) => Math.abs(v) >= 0.005).sort((p, q) => Math.abs(q[1]) - Math.abs(p[1])).slice(0, 8);
    $('#carDiffSub').innerHTML = `Between the top two: bars to the right favour <b>${esc(A.name)}</b>, to the left <b>${esc(B.name)}</b>. Gap: ${(R[a].score - R[b].score).toFixed(2)} points.`;
    hbars($('#carDiff'), items.map(([k, v]) => ({ label: NAMES[k], value: v, html: `<b>${NAMES[k]}</b><br>${fmt(v)} points in favour of ${esc(v >= 0 ? A.name : B.name)}` })), { labelW: 200, width: 480 });
    const scorer = (y, j, ww) => cScore(j, ww);
    const flips = M.WKEYS.map(k => ({ k, t: M.crossover(S.you, A, S.you, B, S.w, k, scorer) })).filter(f => f.t != null && f.t >= 0 && f.t <= 10)
      .sort((p, q) => Math.abs(p.t - S.w[p.k]) - Math.abs(q.t - S.w[q.k])).slice(0, 5);
    $('#carFlip').innerHTML = flips.length ? flips.map(f => {
      const up = f.t > S.w[f.k];
      return `<p>If <b>${WLABEL[f.k].toLowerCase()}</b> mattered ${up ? 'more than' : 'less than'} <b>${f.t.toFixed(1)}/10</b> to you (now ${S.w[f.k]}), <b>${esc(B.name)}</b> would come out ahead.</p>`;
    }).join('') : `<p>No single priority between 0 and 10 flips the order. The gap comes from several factors at once, or from the floor, which isn’t weighted.</p>`;
  }
  const keys = [...new Set(R.flatMap(r => Object.keys(r.c).filter(k => Math.abs(r.c[k]) >= 0.005)))];
  $('#carTable').innerHTML = `<table><thead><tr><th>Factor</th>${C.map(j => `<th class="num"><span class="swatch" style="--c:${COLORS[j.color]}"></span>${esc(j.name)}</th>`).join('')}</tr></thead><tbody>
    <tr><td>Average person (start)</td>${C.map(() => `<td class="num">${M.BASE.toFixed(2)}</td>`).join('')}</tr>
    ${keys.map(k => `<tr><td>${NAMES[k]}</td>${R.map(r => { const v = r.c[k] || 0; return `<td class="num ${v > 0.004 ? 'cell-pos' : v < -0.004 ? 'cell-neg' : ''}">${Math.abs(v) < 0.005 ? '·' : fmt(v)}</td>`; }).join('')}</tr>`).join('')}
    <tr><th>Score</th>${R.map(r => `<th class="num">${r.score.toFixed(2)}</th>`).join('')}</tr></tbody></table>`;
}

// ---------------- lifetime ----------------
const stageJob = src => (src === 'you' ? S.you : S.careers[src] || S.you);
const stageName = src => (src === 'you' ? 'Your current job' : S.careers[src]?.name || 'Removed career');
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
    <div class="grp"><p class="qlab">Discount factor β</p><div class="seg" role="group" aria-label="Discount factor">
      <button type="button" data-beta="class" aria-pressed="${L.mode === 'class'}">0.97 · class</button>
      <button type="button" data-beta="benjamin" aria-pressed="${L.mode === 'benjamin'}">0.91 · Benjamin et al.</button>
      <button type="button" data-beta="custom" aria-pressed="${L.mode === 'custom'}">Custom</button></div>
      ${L.mode === 'custom' ? `<div class="q"><div class="qh"><label for="lifeBeta">β</label><output class="val" id="o-lifeBeta">${L.beta.toFixed(2)}</output></div><input type="range" id="lifeBeta" min="0.80" max="1" step="0.01" value="${L.beta}"></div>` : ''}</div>
    <div class="grp"><div class="q" style="border:0;padding:0"><div class="qh"><label for="lifeH">Years to add up</label><output class="val" id="o-lifeH">${L.horizon} yrs</output></div><input type="range" id="lifeH" min="5" max="45" step="1" value="${L.horizon}"></div></div>
    <div class="grp"><label class="tog"><input type="checkbox" id="lifeAdapt" ${L.adapt ? 'checked' : ''}> Raises fade over time <span class="m">(Di Tella et al. 2010: about 65% of a raise’s effect is gone within 4 years)</span></label></div>`;
  $('#lifeCtrl').querySelectorAll('input[type=range]').forEach(pctFill);
  renderPaths(); renderLifeOut();
}
function renderPaths() {
  const L = S.life;
  const srcOpts = cur => [['you', 'Your current job'], ...S.careers.map((c, i) => [i, c.name])].map(([v, l]) => `<option value="${v}" ${String(v) === String(cur) ? 'selected' : ''}>${esc(l)}</option>`).join('');
  $('#pathEditors').innerHTML = L.paths.map((p, pi) => {
    let used = 0;
    return `<section class="results" style="border-top:4px solid ${COLORS[pi]}"><div class="head" style="display:flex;gap:10px;margin-bottom:8px"><input type="text" class="txt" value="${esc(p.name)}" data-pname="${pi}" aria-label="Path name"></div>
      ${p.stages.map((s, si) => {
        const last = si === p.stages.length - 1;
        const yrs = last ? Math.max(0, L.horizon - used) : +s.years; used += last ? 0 : +s.years;
        return `<div class="stage"><select data-stsrc="${pi}.${si}" aria-label="Stage ${si + 1} career">${srcOpts(s.src)}</select>
          <div class="yrs">${last ? `<span class="m">${yrs} yrs (the rest)</span>` : `<input type="number" min="1" max="40" value="${s.years}" data-styrs="${pi}.${si}" aria-label="Years in stage ${si + 1}"><span class="m">yrs</span>`}</div>
          <button class="rm" type="button" data-strm="${pi}.${si}" ${p.stages.length <= 1 ? 'hidden' : ''} aria-label="Remove stage ${si + 1}" style="border:0;background:none;font-size:20px;color:var(--ink3);cursor:pointer">×</button></div>`;
      }).join('')}
      ${p.stages.length < 4 ? `<button class="btn small ghost" type="button" data-stadd="${pi}" style="margin-top:10px">+ Add a stage</button>` : ''}</section>`;
  }).join('');
}
function renderLifeOut() {
  const L = S.life, H = L.horizon;
  const series = L.paths.map((p, i) => ({ name: p.name || `Path ${i + 1}`, color: HEX[i], values: pathSeries(p) }));
  const lt = series.map(s => M.lifetime(s.values, L.beta));
  const avg = series.map(s => s.values.reduce((a, b) => a + b, 0) / s.values.length);
  const better = lt[0] >= lt[1] ? 0 : 1, gap = Math.abs(lt[0] - lt[1]);
  $('#lifeRes').innerHTML = series.map((s, i) => `<div class="cres ${i === better && gap >= 0.005 ? 'top' : ''}" style="--c:${COLORS[i]}"><div class="rank">${i === better && gap >= 0.005 ? 'Higher lifetime score' : 'Lifetime score'}</div>
    <div class="nm"><span>${esc(s.name)}</span></div><div class="sc">${lt[i].toFixed(2)}</div>
    <div class="meta">discounted at β = ${L.beta.toFixed(2)} · simple average ${avg[i].toFixed(2)}</div></div>`).join('');
  lines($('#lifeChart'), series, { labels: false });
  $('#lifeChart').insertAdjacentHTML('afterbegin', `<div class="legend-row">${series.map(s => `<span><span class="sw" style="background:${s.color}"></span>${esc(s.name)}</span>`).join('')}</div>`);
  weightStrip($('#lifeStrip'), L.beta, H);
  const share5 = M.weightShare(L.beta, Math.min(5, H), H);
  $('#lifeNote').innerHTML = `With β = ${L.beta.toFixed(2)}, the first ${Math.min(5, H)} of ${H} years carry <b>${Math.round(share5 * 100)}%</b> of the weight. ${L.beta < 0.95 ? 'A low β rewards paths that are good early.' : 'A β close to 1 treats later years almost like today.'} Each year uses your current life (partner, health, money worries) and only the career changes; savings aren’t carried between years, so scores can differ slightly from the careers tab.`;
}

// ---------------- method ----------------
let methodDone = false;
function renderMethod() {
  if (methodDone) return; methodDone = true;
  const T = { e: 'Estimated', c: 'Converted', a: 'Assumption', p: 'Preference' };
  $('#paramTable tbody').innerHTML = PARAMS.map(p => `<tr><td><b>${esc(p.name)}</b></td><td>${esc(p.value)}</td><td><span class="tag ${p.type}">${T[p.type]}</span></td>
    <td>${p.ref ? `<a href="${REFS[p.ref].url}" target="_blank" rel="noopener">${esc(REFS[p.ref].cite)}</a>` : '—'}</td><td>${esc(p.loc)}</td><td>${esc(p.design)}${p.strength && p.strength !== '—' ? `<br><span class="m">${esc(p.strength)}</span>` : ''}</td><td>${esc(p.how)}</td></tr>`).join('');
  $('#refList').innerHTML = Object.values(REFS).sort((a, b) => a.full.localeCompare(b.full)).map(r => `<li>${esc(r.full)} <a href="${r.url}" target="_blank" rel="noopener">${esc(r.url.replace(/^https?:\/\//, ''))}</a></li>`).join('');
}

// ---------------- events ----------------
document.addEventListener('input', e => {
  const t = e.target;
  if (t.matches('input[type=range]')) pctFill(t);
  if (t.dataset.p) {
    const p = t.dataset.p, v = readInput(t);
    if (p.startsWith('wi.')) { S.wi[p.slice(3)] = v; save(); }
    else set(p, v);
    const o = document.getElementById('o-' + p); if (o) o.textContent = fmtFns[t.dataset.f || 'score'](v);
    if (t.dataset.struct) return; // handled on change
    if (p === 'you.wander' || p === 'you.lift') { renderModelOutputsLight(); return; }
    if (current === 'model') renderModelOutputs();
    if (current === 'whatif') { renderWhatIfOut(); syncPresetChips(); }
    return;
  }
  if (t.dataset.c) {
    const [i, k] = t.dataset.c.split('.'); S.careers[+i][k] = t.type === 'text' ? t.value : (t.value === '' ? 0 : +t.value); save();
    const o = document.getElementById(`o-c${i}${k}`); if (o) o.textContent = fmtFns[t.dataset.f || 'score'](+t.value);
    renderCareerOut(); return;
  }
  if (t.dataset.city) { S.city[t.dataset.city] = +t.value || 0; save(); renderCareerOut(); return; }
  if (t.dataset.acth) { S.you.acts[t.dataset.acth].h = +t.value; t.nextElementSibling.textContent = t.value + 'h'; save(); renderModelOutputsLight(); return; }
  if (t.id === 'lifeBeta') { S.life.beta = +t.value; $('#o-lifeBeta').textContent = (+t.value).toFixed(2); save(); renderLifeOut(); return; }
  if (t.id === 'lifeH') { S.life.horizon = +t.value; $('#o-lifeH').textContent = t.value + ' yrs'; save(); renderPaths(); renderLifeOut(); return; }
  if (t.dataset.styrs) { const [pi, si] = t.dataset.styrs.split('.').map(Number); S.life.paths[pi].stages[si].years = Math.max(1, Math.min(40, +t.value || 1)); save(); renderLifeOut(); return; }
  if (t.dataset.pname) { S.life.paths[+t.dataset.pname].name = t.value; save(); renderLifeOut(); return; }
});
function renderModelOutputsLight() { const m = M.moodScore(S.you, ACTS); const n = document.querySelector('#moodBox .mood .n'); if (n) n.textContent = fmt(m.total); }
function syncPresetChips() { document.querySelectorAll('[data-preset]').forEach(b => { const p = PRESETS.find(x => x.id === b.dataset.preset); b.setAttribute('aria-pressed', Object.entries(p.set(S.you)).every(([k, v]) => S.wi[k] === v)); }); }

document.addEventListener('change', e => {
  const t = e.target;
  if (t.dataset.p && t.dataset.struct) {
    const p = t.dataset.p, v = readInput(t);
    if (p.startsWith('wi.')) S.wi[p.slice(3)] = v; else set(p, v);
    save(); render(); return;
  }
  if (t.dataset.act) { S.you.acts[t.dataset.act].on = t.checked; save(); renderMood(); return; }
  if (t.id === 'addAct' && t.value) { S.extraActs.push(t.value); S.you.acts[t.value].on = true; save(); renderMood(); return; }
  if (t.id === 'wiLink') { S.wiLink = t.checked; save(); renderWhatIfOut(); return; }
  if (t.id === 'sameCity') { S.sameCity = t.checked; save(); renderCareers(); return; }
  if (t.id === 'lifeAdapt') { S.life.adapt = t.checked; save(); renderLifeOut(); return; }
  if (t.dataset.stsrc) { const [pi, si] = t.dataset.stsrc.split('.').map(Number); S.life.paths[pi].stages[si].src = t.value === 'you' ? 'you' : +t.value; save(); renderLifeOut(); return; }
  if (t.dataset.styrs) { renderPaths(); return; }
  if (t.dataset.c && t.type === 'text') { renderCareerOut(); }
});

document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.step != null) { S.step = +b.dataset.step; save(); renderSteps(); $('#stepPanel').focus?.(); return; }
  if (b.id === 'nextStep') {
    if (S.step < STEPS.length - 1) { S.step++; save(); renderSteps(); document.querySelector('.builder').scrollIntoView({ behavior: 'smooth', block: 'start' }); }
    else document.querySelector('#v-model .results').scrollIntoView({ behavior: 'smooth', block: 'start' });
    return;
  }
  if (b.id === 'prevStep') { if (S.step > 0) { S.step--; save(); renderSteps(); } return; }
  if (b.id === 'resetW') { S.w = Object.fromEntries(M.WKEYS.map(k => [k, 5])); save(); renderModel(); return; }
  if (b.id === 'shareBtn') { share(b); return; }
  if (b.dataset.preset) {
    const p = PRESETS.find(x => x.id === b.dataset.preset), vals = p.set(S.you);
    const on = Object.entries(vals).every(([k, v]) => S.wi[k] === v);
    for (const [k, v] of Object.entries(vals)) { if (on) delete S.wi[k]; else S.wi[k] = v; }
    save(); renderWhatIf(); return;
  }
  if (b.id === 'wiReset') { S.wi = {}; S.wiLink = false; save(); renderWhatIf(); return; }
  if (b.dataset.add) {
    if (S.careers.length >= 4) return;
    const used = S.careers.map(c => c.color), color = [0, 1, 2, 3].find(c => !used.includes(c));
    S.careers.push({ ...clone(CAREER_PRESETS[b.dataset.add]), preset: b.dataset.add, color }); save(); renderCareers(); return;
  }
  if (b.dataset.rm != null) {
    const i = +b.dataset.rm; S.careers.splice(i, 1);
    S.life.paths.forEach(p => p.stages.forEach(s => { if (s.src !== 'you') { if (s.src === i) s.src = 'you'; else if (s.src > i) s.src--; } }));
    save(); renderCareers(); return;
  }
  if (b.dataset.beta) { const m = b.dataset.beta; S.life.mode = m; if (m === 'class') S.life.beta = 0.97; if (m === 'benjamin') S.life.beta = 0.91; save(); renderLife(); return; }
  if (b.dataset.stadd != null) { const p = S.life.paths[+b.dataset.stadd]; const last = p.stages[p.stages.length - 1]; p.stages.splice(p.stages.length - 1, 0, { src: last.src, years: 2 }); save(); renderLife(); return; }
  if (b.dataset.strm) { const [pi, si] = b.dataset.strm.split('.').map(Number); S.life.paths[pi].stages.splice(si, 1); save(); renderLife(); return; }
  if (b.id === 'clearData') { try { localStorage.removeItem(KEY); } catch { /* ignore */ } S = defaults(); homeDone = true; b.textContent = 'cleared'; return; }
});

async function share(btn) {
  const r = yScore(), lv = levers(S.you, S.w)[0];
  const url = location.origin + location.pathname;
  const txt = `My modelled life satisfaction: ${r.score.toFixed(1)}/10 (the average person is 7.16).${lv ? ` My biggest lever: ${lv.label.toLowerCase()} (${fmt(lv.d)}).` : ''} Build your own: ${url}`;
  try { await navigator.clipboard.writeText(txt); btn.textContent = 'Copied to clipboard'; }
  catch { window.prompt('Copy this summary:', txt); }
  setTimeout(() => { btn.textContent = 'Copy a shareable summary'; }, 2200);
}

// header shadow + mobile pill
addEventListener('scroll', () => $('#top').classList.toggle('scrolled', scrollY > 8), { passive: true });
if ('IntersectionObserver' in window) {
  new IntersectionObserver(es => es.forEach(en => $('#pill').classList.toggle('hide', en.isIntersecting)), { threshold: 0.3 }).observe($('#scoreCard'));
  new IntersectionObserver(es => es.forEach(en => $('#wiPill').classList.toggle('hide', en.isIntersecting)), { threshold: 0.3 }).observe($('#wiOut'));
}
let rzT, lastW = innerWidth;
addEventListener('resize', () => { clearTimeout(rzT); rzT = setTimeout(() => { if (Math.abs(innerWidth - lastW) > 40) { lastW = innerWidth; if (current === "home") homeDone = false; render(); } }, 200); });
addEventListener('hashchange', route);
route();

// Small, dependency-free SVG charts with hover tooltips.
const NS = 'http://www.w3.org/2000/svg';
export const fmt = (v, d = 2) => (v >= 0 ? '+' : '−') + Math.abs(v).toFixed(d);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// ---- tooltip (one for the page) ----
let tip;
function tipEl() {
  if (!tip) { tip = document.createElement('div'); tip.className = 'tip'; tip.setAttribute('role', 'tooltip'); document.body.appendChild(tip); }
  return tip;
}
export function showTip(html, x, y) {
  const t = tipEl(); t.innerHTML = html; t.style.opacity = 1;
  const r = t.getBoundingClientRect(), pad = 12;
  let left = x + pad, top = y - r.height - pad;
  if (left + r.width > innerWidth - 8) left = x - r.width - pad;
  if (top < 8) top = y + pad;
  t.style.transform = `translate(${Math.max(8, left)}px, ${top}px)`;
}
export const hideTip = () => { if (tip) tip.style.opacity = 0; };
export function bindTip(node, html) {
  node.addEventListener('pointermove', e => showTip(typeof html === 'function' ? html() : html, e.clientX, e.clientY));
  node.addEventListener('pointerleave', hideTip);
  node.setAttribute('tabindex', '0');
  node.addEventListener('focus', () => { const r = node.getBoundingClientRect(); showTip(typeof html === 'function' ? html() : html, r.left + r.width / 2, r.top); });
  node.addEventListener('blur', hideTip);
}

function svg(w, h, cls) {
  const s = document.createElementNS(NS, 'svg');
  s.setAttribute('viewBox', `0 0 ${w} ${h}`); s.setAttribute('class', cls || 'chart'); s.setAttribute('preserveAspectRatio', 'xMidYMid meet');
  return s;
}
function el(name, attrs, parent) {
  const n = document.createElementNS(NS, name);
  for (const k in attrs) n.setAttribute(k, attrs[k]);
  if (parent) parent.appendChild(n);
  return n;
}
function text(parent, x, y, str, attrs = {}) { const t = el('text', { x, y, ...attrs }, parent); t.textContent = str; return t; }
// bar with rounded data end (4px) anchored to the baseline
function barPath(x0, x1, y, h, r = 4) {
  const left = Math.min(x0, x1), right = Math.max(x0, x1), w = right - left;
  r = Math.min(r, w / 2, h / 2);
  if (x1 >= x0) return `M${left},${y}H${right - r}Q${right},${y} ${right},${y + r}V${y + h - r}Q${right},${y + h} ${right - r},${y + h}H${left}Z`;
  return `M${right},${y}H${left + r}Q${left},${y} ${left},${y + r}V${y + h - r}Q${left},${y + h} ${left + r},${y + h}H${right}Z`;
}
function colPath(x, y0, y1, w, r = 4) { // vertical bar, rounded at the data end (top)
  const top = Math.min(y0, y1), h = Math.abs(y1 - y0); r = Math.min(r, w / 2, h);
  return `M${x},${top + h}V${top + r}Q${x},${top} ${x + r},${top}H${x + w - r}Q${x + w},${top} ${x + w},${top + r}V${top + h}Z`;
}

/** Histogram of the SOEP 0–10 distribution with an optional marker at `mark`. */
export function histogram(host, dist, { mark = null, markLabel = 'You', animate = false, height = 180, avg = 7.16 } = {}) {
  const W = 520, H = height, pb = 26, pt = 42;
  const s = svg(W, H, 'chart hist');
  const n = dist.reduce((a, b) => a + b, 0), max = Math.max(...dist);
  const bw = W / 11;
  dist.forEach((v, i) => {
    const h = (H - pb - pt) * v / max, x = i * bw + 3, y = H - pb - h;
    const p = el('path', { d: colPath(x, H - pb, y, bw - 6), class: 'hbar' + (mark != null && Math.round(mark) === i ? ' on' : '') }, s);
    if (animate) { p.style.transformOrigin = `0 ${H - pb}px`; p.style.animation = `grow .9s cubic-bezier(.2,.8,.2,1) ${i * 55}ms both`; }
    bindTip(p, `<b>${i} out of 10</b><br>${(100 * v / n).toFixed(1)}% of answers<br><span class="m">${v.toLocaleString()} of ${n.toLocaleString()}</span>`);
    text(s, x + (bw - 6) / 2, H - 8, String(i), { class: 'ax', 'text-anchor': 'middle' });
  });
  const ax = x => (x + 0.5) * bw;
  el('line', { x1: ax(avg), x2: ax(avg), y1: pt - 6, y2: H - pb, class: 'avg' }, s);
  text(s, ax(avg) - 6, pt - 6, `average ${avg.toFixed(2)}`, { class: 'ax', 'text-anchor': 'end' });
  if (mark != null) {
    const g = el('g', { class: 'mark', style: `transform:translateX(${ax(mark)}px)` }, s);
    const right = mark < 7.5;
    el('line', { x1: 0, x2: 0, y1: pt - 26, y2: H - pb, class: 'markline' }, g);
    el('circle', { cx: 0, cy: pt - 26, r: 5, class: 'markdot' }, g);
    text(g, right ? 9 : -9, pt - 22, `${markLabel} ${mark.toFixed(1)}`, { class: 'marklbl', 'text-anchor': right ? 'start' : 'end' });
  }
  host.replaceChildren(s);
  return s;
}

/** Waterfall from the 7.16 baseline through each contribution to the final score. */
const hostW = (host, dflt) => Math.max(300, Math.round(host.clientWidth || dflt));
export function waterfall(host, base, items, total, { names }) {
  const rows = items.filter(([, v]) => Math.abs(v) >= 0.005).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1]));
  const W = hostW(host, 760), compact = W < 560, gap = 2, R = 58, top = 8;
  const rh = compact ? 44 : 30, L = compact ? 4 : Math.min(210, W * 0.42);
  const H = top + (rows.length + 2) * (rh + gap) + 24;
  let lo = base, hi = base, run = base;
  rows.forEach(([, v]) => { run += v; lo = Math.min(lo, run); hi = Math.max(hi, run); });
  lo = Math.min(lo, total) - 0.15; hi = Math.max(hi, total) + 0.15;
  const sx = v => L + (W - L - R) * (v - lo) / (hi - lo);
  const s = svg(W, H, 'chart wf');
  // gridlines on whole points
  const stepG = hi - lo > 4 ? 1 : 0.5;
  for (let g = Math.ceil(lo / stepG) * stepG; g <= hi; g += stepG) {
    el('line', { x1: sx(g), x2: sx(g), y1: top, y2: H - 22, class: 'grid' }, s);
    text(s, sx(g), H - 6, g.toFixed(stepG < 1 ? 1 : 0), { class: 'ax', 'text-anchor': 'middle' });
  }
  let y = top; run = base;
  const row = (label, x0, x1, cls, val, tipHtml) => {
    if (compact) text(s, 4, y + 14, label, { class: 'lbl' });
    else text(s, L - 12, y + rh / 2 + 5, label, { class: 'lbl', 'text-anchor': 'end' });
    const by = compact ? y + 20 : y + 3, bh = compact ? 18 : rh - 6;
    const p = el('path', { d: barPath(x0, x1 === x0 ? x0 + 1 : x1, by, bh), class: cls }, s);
    text(s, W - 4, compact ? y + 34 : y + rh / 2 + 5, val, { class: 'val', 'text-anchor': 'end' });
    const hit = el('rect', { x: 0, y, width: W, height: rh, class: 'hit' }, s);
    bindTip(hit, tipHtml);
    y += rh + gap; return p;
  };
  row('Average person', sx(lo), sx(base), 'wfbase', base.toFixed(2), `<b>Starting point</b><br>Average life satisfaction in the German panel (SOEP): 7.16`);
  rows.forEach(([k, v]) => {
    const a = run, b = run + v; run = b;
    row(names[k] || k, sx(a), sx(b), v >= 0 ? 'pos' : 'neg', fmt(v), `<b>${esc(names[k] || k)}</b><br>${fmt(v)} points<br><span class="m">running total ${b.toFixed(2)}</span>`);
  });
  row('Your score', sx(lo), sx(total), 'wftotal', total.toFixed(2), `<b>Your modelled life satisfaction</b><br>${total.toFixed(2)} out of 10`);
  host.replaceChildren(s);
}

/** Horizontal bars from zero (diverging when values have both signs). items: [{label, value, html?, cls?}] */
export function hbars(host, items, { unit = 'points', labelW = 230, digits = 2, width = 640 } = {}) {
  const W = hostW(host, width), compact = W < 420, gap = 2, R = 58;
  const rh = compact ? 44 : 30;
  labelW = compact ? 0 : Math.min(labelW, W * 0.48);
  const H = items.length * (rh + gap) + 4;
  const m = Math.max(0.05, ...items.map(i => Math.abs(i.value)));
  const both = items.some(i => i.value < 0) && items.some(i => i.value > 0);
  const z = both ? labelW + (W - labelW - R) / 2 : labelW;
  const span = both ? (W - labelW - R) / 2 : (W - labelW - R);
  const s = svg(W, H, 'chart hb');
  if (!compact) el('line', { x1: z, x2: z, y1: 0, y2: H, class: 'zero' }, s);
  items.forEach((it, i) => {
    const y = i * (rh + gap);
    if (compact) el('line', { x1: z, x2: z, y1: y + 18, y2: y + 40, class: 'zero' }, s);
    if (compact) text(s, 0, y + 14, it.label, { class: 'lbl' });
    else text(s, labelW - 12, y + rh / 2 + 5, it.label, { class: 'lbl', 'text-anchor': 'end' });
    const xEnd = it.value === 0 ? z + 0.5 : both ? z + span * it.value / m : z + span * Math.abs(it.value) / m;
    el('path', { d: barPath(z, xEnd, compact ? y + 21 : y + 4, compact ? 16 : rh - 8), class: it.cls || (it.value >= 0 ? 'pos' : 'neg') }, s);
    text(s, W - 4, compact ? y + 34 : y + rh / 2 + 5, it.valText ?? fmt(it.value, digits), { class: 'val', 'text-anchor': 'end' });
    const hit = el('rect', { x: 0, y, width: W, height: rh, class: 'hit' }, s);
    bindTip(hit, it.html || `<b>${esc(it.label)}</b><br>${fmt(it.value, digits)} ${unit}`);
  });
  host.replaceChildren(s);
}

/** Step-line chart of yearly scores for up to 4 series, with crosshair tooltip. */
export function lines(host, series, { yMin, yMax, xLabel = 'Year', height = 260, labels = true } = {}) {
  const W = hostW(host, 760), H = height, L = 40, R = 16, T = 14, B = 30;
  const T_ = Math.max(...series.map(s => s.values.length));
  const vals = series.flatMap(s => s.values);
  const lo = yMin ?? Math.floor((Math.min(...vals) - 0.2) * 2) / 2, hi = yMax ?? Math.ceil((Math.max(...vals) + 0.2) * 2) / 2;
  const sx = t => L + (W - L - R) * t / Math.max(1, T_), sy = v => T + (H - T - B) * (1 - (v - lo) / (hi - lo));
  const s = svg(W, H, 'chart ln');
  for (let g = lo; g <= hi + 1e-9; g += (hi - lo) > 3 ? 1 : 0.5) {
    el('line', { x1: L, x2: W - R, y1: sy(g), y2: sy(g), class: 'grid' }, s);
    text(s, L - 8, sy(g) + 4, g.toFixed((hi - lo) > 3 ? 0 : 1), { class: 'ax', 'text-anchor': 'end' });
  }
  const stepX = T_ > 20 ? 5 : T_ > 10 ? 2 : 1;
  for (let t = 0; t <= T_; t += stepX) text(s, sx(t), H - 10, String(t), { class: 'ax', 'text-anchor': 'middle' });
  series.forEach(se => {
    let d = '';
    se.values.forEach((v, t) => { d += (t ? `L${sx(t)},${sy(v)}` : `M${sx(t)},${sy(v)}`) + `L${sx(t + 1)},${sy(v)}`; });
    el('path', { d, class: 'line', stroke: se.color }, s);
    const last = se.values.length - 1;
    if (labels && last >= 0) text(s, sx(last + 1) - 4, sy(se.values[last]) - 8, se.name, { class: 'lbl', 'text-anchor': 'end' });
  });
  const cross = el('line', { y1: T, y2: H - B, class: 'cross', style: 'opacity:0' }, s);
  const hit = el('rect', { x: L, y: T, width: W - L - R, height: H - T - B, class: 'hit' }, s);
  hit.addEventListener('pointermove', e => {
    const r = s.getBoundingClientRect(), x = (e.clientX - r.left) * W / r.width;
    const t = Math.max(0, Math.min(T_ - 1, Math.floor((x - L) / ((W - L - R) / T_))));
    cross.setAttribute('x1', sx(t + 0.5)); cross.setAttribute('x2', sx(t + 0.5)); cross.style.opacity = 1;
    showTip(`<b>Year ${t + 1}</b><br>` + series.map(se => `<span class="sw" style="background:${se.color}"></span>${esc(se.name)}: ${se.values[t]?.toFixed(2) ?? '—'}`).join('<br>'), e.clientX, e.clientY);
  });
  hit.addEventListener('pointerleave', () => { cross.style.opacity = 0; hideTip(); });
  host.replaceChildren(s);
}

/** Thin strip showing how much weight each year gets under discount factor β. */
export function weightStrip(host, beta, T) {
  const W = hostW(host, 760), H = 46, L = 40, R = 16;
  const s = svg(W, H, 'chart strip');
  const ws = Array.from({ length: T }, (_, t) => Math.pow(beta, t)), sum = ws.reduce((a, b) => a + b, 0), mx = ws[0];
  const bw = (W - L - R) / T;
  ws.forEach((w, t) => {
    const h = 30 * w / mx;
    const p = el('path', { d: colPath(L + t * bw + 1, 34, 34 - h, Math.max(1, bw - 2), 2), class: 'wbar' }, s);
    bindTip(p, `<b>Year ${t + 1}</b><br>${(100 * w / sum).toFixed(1)}% of the total weight`);
  });
  text(s, L - 8, 30, 'weight', { class: 'ax', 'text-anchor': 'end' });
  host.replaceChildren(s);
}

/** Animate a number from its current shown value to `to`. */
export function tween(node, to, { digits = 1, ms = 650 } = {}) {
  const from = parseFloat(node.dataset.v ?? to);
  node.dataset.v = to;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || Math.abs(from - to) < 1e-6) { node.textContent = to.toFixed(digits); return; }
  const t0 = performance.now();
  const step = now => {
    const k = Math.min(1, (now - t0) / ms), e = 1 - Math.pow(1 - k, 3);
    node.textContent = (from + (to - from) * e).toFixed(digits);
    if (k < 1 && node.dataset.v == String(to)) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

// ---- the smiley: a face that always smiles, a little more as the score rises ----
// Mouth depth runs from a gentle smile (score 0) to a wide grin (score 10); it never frowns.
export const mouthPath = (r, score) => {
  const k = Math.min(1, Math.max(0, score / 10)), w = r * (0.42 + 0.08 * k), y = r * 0.2, d = r * (0.1 + 0.32 * k);
  return `M${-w},${y}Q0,${y + d * 2} ${w},${y}`;
};
export function faceSVG(score = 7, cls = '') {
  const r = 50;
  return `<svg class="smiley ${cls}" viewBox="-56 -56 112 112" aria-hidden="true"><circle class="sf" r="${r}"/><g class="eyes"><ellipse cx="-17" cy="-12" rx="5.5" ry="7.5"/><ellipse cx="17" cy="-12" rx="5.5" ry="7.5"/></g><path class="mouth" d="${mouthPath(r, score)}"/></svg>`;
}

// ---- the "bloom": a living picture of your utility function ----
// Each factor is a petal on a ring, coloured by its part of life. The ring is the average person (7.16). Petals grow
// outward for factors that lift your score and inward (lighter) for factors that lower it. Petal length uses a
// square-root scale so small effects stay visible; the tooltip gives the exact value. A smiley sits in the middle.
export const DOMAINS = [
  ['Work', ['job', 'hours', 'tired', 'worry', 'family', 'cowork', 'secure', 'boss', 'wfh', 'commute', 'growth', 'promo', 'control', 'flex', 'safety']],
  ['Money', ['income', 'cushion', 'invest', 'buytime']],
  ['Relationships', ['partner', 'kids']],
  ['Health', ['mental', 'health']],
];
export function bloom(host, c, { names = {}, score = null, size = 400 } = {}) {
  const S = size, C = S / 2, R = S * 0.3, r0 = S * 0.16, outMax = S * 0.135, inMax = R - r0 - 10;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let st = host._bloom;
  if (!st || st.size !== S) {
    const s = svg(S, S, 'chart bloom');
    s.setAttribute('role', 'img');
    const gap = 1.4, slots = DOMAINS.reduce((a, [, ks]) => a + ks.length, 0) + gap * DOMAINS.length, step = (Math.PI * 2) / slots;
    const ringG = el('g', { class: 'breathe' }, s);
    el('circle', { cx: C, cy: C, r: R, class: 'ring' }, ringG);
    const bars = {};
    let a = -Math.PI / 2 + step * gap / 2;
    DOMAINS.forEach(([dname, keys]) => {
      const a0 = a, dc = ({ Relationships: 'people' })[dname] || dname.toLowerCase();
      const arcG = el('g', {}, s);
      keys.forEach(k => {
        const ang = a + step / 2;
        const g = el('g', { class: 'pg d-' + dc }, s);
        const line = el('line', { x1: C + R * Math.cos(ang), y1: C + R * Math.sin(ang), x2: C + R * Math.cos(ang), y2: C + R * Math.sin(ang), class: 'petal' }, g);
        const hit = el('line', { x1: C + (r0 + 6) * Math.cos(ang), y1: C + (r0 + 6) * Math.sin(ang), x2: C + (R + outMax + 6) * Math.cos(ang), y2: C + (R + outMax + 6) * Math.sin(ang), class: 'phit' }, g);
        bars[k] = { line, ang, len: 0 };
        bindTip(hit, () => { const v = st.vals[k] || 0; return `<b>${esc(names[k] || k)}</b><br>${Math.abs(v) < 0.005 ? 'No effect with your answers' : (v > 0 ? 'Lifts your score ' : 'Lowers your score ') + fmt(v)}<br><span class="m">${dname}</span>`; });
        a += step;
      });
      const p0 = [C + R * Math.cos(a0 + step * 0.2), C + R * Math.sin(a0 + step * 0.2)], p1 = [C + R * Math.cos(a - step * 0.2), C + R * Math.sin(a - step * 0.2)];
      el('path', { d: `M${p0[0]},${p0[1]}A${R},${R} 0 ${a - a0 > Math.PI ? 1 : 0} 1 ${p1[0]},${p1[1]}`, class: 'darc d-' + dc }, arcG);
      const mid = (a0 + a) / 2, lr = R + outMax + S * 0.06;
      text(s, C + lr * Math.cos(mid), C + lr * Math.sin(mid) + 5, dname, { class: 'dlbl d-' + dc, 'text-anchor': 'middle' });
      a += step * gap;
    });
    // the face
    const fr = r0, face = el('g', { class: 'face', transform: `translate(${C},${C})` }, s);
    const inner = el('g', { class: 'face-in' }, face);
    el('circle', { r: fr, class: 'sf' }, inner);
    const cheeks = el('g', { class: 'cheeks' }, inner);
    el('ellipse', { cx: -fr * 0.55, cy: fr * 0.18, rx: fr * 0.16, ry: fr * 0.1 }, cheeks);
    el('ellipse', { cx: fr * 0.55, cy: fr * 0.18, rx: fr * 0.16, ry: fr * 0.1 }, cheeks);
    const eyes = el('g', { class: 'eyes' }, inner);
    el('ellipse', { cx: -fr * 0.34, cy: -fr * 0.22, rx: fr * 0.11, ry: fr * 0.15 }, eyes);
    el('ellipse', { cx: fr * 0.34, cy: -fr * 0.22, rx: fr * 0.11, ry: fr * 0.15 }, eyes);
    const mouth = el('path', { class: 'mouth', d: mouthPath(fr, 7), 'stroke-width': fr * 0.11 }, inner);
    host.replaceChildren(s);
    st = host._bloom = { size: S, s, bars, face, mouth, cheeks, fr, vals: {}, raf: 0, score: null, mraf: 0 };
  }
  st.vals = { ...c };
  const target = {};
  for (const k in st.bars) {
    const v = c[k] || 0, m = Math.sqrt(Math.min(Math.abs(v), 0.6) / 0.6);
    target[k] = Math.abs(v) < 0.005 ? 0 : v > 0 ? Math.max(5, outMax * m) : -Math.max(5, inMax * m);
    st.bars[k].line.setAttribute('class', 'petal ' + (target[k] > 0 ? 'pos' : target[k] < 0 ? 'neg' : 'zero'));
  }
  if (score != null) {
    st.s.setAttribute('aria-label', `Modelled life satisfaction ${score.toFixed(1)} out of 10`);
    const from = st.score ?? score;
    if (st.score != null && score - st.score > 0.02 && !reduce) { st.face.classList.remove('beam'); void st.face.getBBox; requestAnimationFrame(() => st.face.classList.add('beam')); setTimeout(() => st.face.classList.remove('beam'), 900); }
    st.score = score;
    st.cheeks.style.opacity = Math.max(0, Math.min(0.75, (score - 6) / 4 * 0.75));
    cancelAnimationFrame(st.mraf);
    if (reduce || Math.abs(from - score) < 1e-6) st.mouth.setAttribute('d', mouthPath(st.fr, score));
    else {
      const t0 = performance.now();
      const mt = now => { const k = Math.min(1, (now - t0) / 700), e = 1 - Math.pow(1 - k, 3); st.mouth.setAttribute('d', mouthPath(st.fr, from + (score - from) * e)); if (k < 1) st.mraf = requestAnimationFrame(mt); };
      st.mraf = requestAnimationFrame(mt);
    }
  }
  const draw = f => {
    for (const k in st.bars) {
      const b = st.bars[k], len = b.from + (target[k] - b.from) * f; b.len = len;
      b.line.setAttribute('x2', C + (R + len) * Math.cos(b.ang)); b.line.setAttribute('y2', C + (R + len) * Math.sin(b.ang));
    }
  };
  for (const k in st.bars) st.bars[k].from = st.bars[k].len;
  cancelAnimationFrame(st.raf);
  if (reduce) { draw(1); return; }
  const t0 = performance.now();
  const tick = now => { const k = Math.min(1, (now - t0) / 700), e = 1 - Math.pow(1 - k, 3); draw(e); if (k < 1) st.raf = requestAnimationFrame(tick); };
  st.raf = requestAnimationFrame(tick);
}

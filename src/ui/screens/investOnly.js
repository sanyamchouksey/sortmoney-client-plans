/* Investment-only plans (a client JSON with "investOnly": true, for example drgauravsorted): only Suggested funds and
   Projections are used, the other screens are greyed out in the side panel (src/ui/render.js).
   Everything comes from state.inv: the monthly SIP, the years, an optional lump sum today, and each fund's
   allocation %, expected return % and why we picked it. All of it is typed in on the page and saved like any change. */

import { head } from '@/ui/layout/pageHeader';
import { SEED } from '@/plan/seed';
import { grow, RANGE, spread } from '@/engine/range75';
import { advNoteBox, fmtNote, fnum, fundC } from '@/ui/parts/advNote';
import { fold } from '@/ui/parts/folds';
import { render } from '@/ui/render';
import { folds, persist, state } from '@/ui/state/store';
import { esc } from '@/ui/utils/dom';
import { amt, fmtIn, money, monthName } from '@/ui/utils/format';

export const MAXF = 15;
const inv = () => state.inv;
const totalPct = () => inv().funds.reduce((a, f) => a + (f.pct || 0), 0);

/* Month by month: each fund gets its share of the SIP at the start of the month and grows at its own yearly return.
   The SIP rises by state.step % each year only when the yearly-raise switch is on. */
/* which: 'lo' or 'hi' runs every fund at the low or high end of its range (its realistic return where none is typed). */
export const hasBand = (v = inv()) => v.funds.some(f => Number.isFinite(f.lo) || Number.isFinite(f.hi));
const rateOf = (f, which) => which && Number.isFinite(f[which]) ? f[which] : (f.ret || 0);
export function invProject(v = inv(), which) {
  const raise = state.stepOn ? (state.step || 0) / 100 : 0, tp = v.funds.reduce((a, f) => a + (f.pct || 0), 0) || 100;
  const F = v.funds.map(f => ({ ...f, share: (f.pct || 0) / tp, r: Math.pow(1 + rateOf(f, which) / 100, 1 / 12) - 1, val: 0, put: 0 }));
  // With steps (v.stp) the lump sum waits in the liquid fund and moves into the funds in equal parts, one a month.
  const stp = v.stp && v.lump > 0 ? v.stp : null, rl = stp ? Math.pow(1 + stp.ret / 100, 1 / 12) - 1 : 0;
  let liquid = stp ? v.lump : 0;
  if (!stp) F.forEach(f => { f.val = f.put = (v.lump || 0) * f.share; });
  const years = [{ y: 0, put: v.lump || 0, val: v.lump || 0, sip: v.monthly }];
  let sip = v.monthly, t = 0;
  for (let y = 1; y <= v.years; y++) {
    for (let m = 0; m < 12; m++, t++) {
      if (stp && t < stp.steps) { const move = liquid / (stp.steps - t); liquid -= move; F.forEach(f => { f.val += move * f.share; f.put += v.lump / stp.steps * f.share; }); }
      F.forEach(f => { const add = sip * f.share; f.put += add; f.val = (f.val + add) * (1 + f.r); });
      liquid *= 1 + rl;
    }
    years.push({ y, sip, put: F.reduce((a, f) => a + f.put, 0) + (stp && t < stp.steps ? v.lump * (stp.steps - t) / stp.steps : 0), val: F.reduce((a, f) => a + f.val, 0) + liquid });
    sip *= 1 + raise;
  }
  const end = years[years.length - 1];
  return { years, funds: F, put: end.put, val: end.val, wret: F.reduce((a, f) => a + f.share * rateOf(f, which), 0) };
}

/* The summary strip at the top of Suggested funds and Projections: equal columns, each a title and a figure. */
const statIn = (k, val, label) => `<div class="iv-stat"><span class="iv-sl">${label}</span><span class="iv-in iv-sv"><input data-inv="${k}" inputmode="decimal" value="${esc(fmtIn(val))}" aria-label="${label}"></span></div>`;
const stat = (label, val, cls = '', warn = '') => `<div class="iv-stat ${cls}"><span class="iv-sl">${label}</span><b class="iv-sv">${val}</b>${warn ? `<small class="negative">${warn}</small>` : ''}</div>`;
const numIn = (k, val, aria, ph = '') => `<input data-inv="${k}" inputmode="decimal" value="${val}" placeholder="${ph}" aria-label="${aria}">`;
const stepSwitch = () => `<label class="steptoggle iv-raise"><input type="checkbox" data-steptoggle ${state.stepOn ? 'checked' : ''}><span class="st-track"></span>Raise the SIP by ${state.step || 5}% each year</label>`;
/* A lump sum moved in steps, with no monthly SIP (for example lalitmausaji). */
export const lumpOnly = v => !!(v && v.stp && v.lump > 0 && !v.monthly);
/* The v2 look (client file "theme": "v2", src/styles/96-m3.css): each screen opens with a row of figure cards,
   each a label and a number, and the boxes to type in sit on top of the card they change. */
const V2 = () => SEED.theme === 'v2';
const card = (label, val, sub = '', cls = '') => `<div class="m3-stat ${cls}"><span>${label}</span><b>${val}</b>${sub ? `<small>${sub}</small>` : ''}</div>`;
export const field = (k, val, label, cls = '', ph = '') => `<label class="m3-field ${cls}"><span>${label}</span><input data-inv="${k}" inputmode="decimal" value="${val ? esc(fmtIn(val)) : ''}" placeholder="${ph}"></label>`;
/* the money boxes: a lump sum (with steps), and a monthly SIP that can be added to any plan */
const amountFields = v => `${v.stp ? field('lump', v.lump, 'Lump sum (₹)') : ''}${field('monthly', v.monthly, 'Monthly SIP (₹)', 'sip', v.stp ? '+ Add a SIP' : '0')}`;
/* each fund's money: its share of each round of the lump sum, and of the SIP */
const roundEach = (v, f) => v.stp && v.lump > 0 ? v.lump / v.stp.steps * (f.pct || 0) / (totalPct() || 100) : 0;
const sipEach = (v, f) => (v.monthly || 0) * (f.pct || 0) / (totalPct() || 100);
const kindsLine = F => { const c = {}; F.forEach(f => { const k = (f.kind || 'other').toLowerCase().replace(/\s*cap\b/, ' cap').replace('smallcap', 'small cap').replace('midcap', 'mid cap').trim(); c[k] = (c[k] || 0) + 1; }); return Object.entries(c).map(([k, n]) => n + ' ' + k).join(', '); };
function allocPic(v) {   // a ring of the funds' shares, in their colours and numbers
  const tp = totalPct() || 100; let a = -Math.PI / 2; const cx = 80, cy = 80, R = 56, r = 34;
  const seg = v.funds.map((f, i) => { const s = (f.pct || 0) / tp * Math.PI * 2, a0 = a, a1 = a + s; a = a1; const P = (ang, rad) => [cx + rad * Math.cos(ang), cy + rad * Math.sin(ang)].map(n => n.toFixed(2)).join(' '), big = s > Math.PI ? 1 : 0, m = (a0 + a1) / 2;
    return `<path d="M${P(a0, R)}A${R} ${R} 0 ${big} 1 ${P(a1, R)}L${P(a1, r)}A${r} ${r} 0 ${big} 0 ${P(a0, r)}Z" fill="${fundC(i)}" stroke="#fff" stroke-width="2"/><text x="${(cx + 45 * Math.cos(m)).toFixed(1)}" y="${(cy + 45 * Math.sin(m) + 4).toFixed(1)}" text-anchor="middle" font-size="12" font-weight="700" fill="#fff">${i + 1}</text>`; }).join('');
  return `<svg viewBox="0 0 160 160" role="img" aria-label="${v.funds.length} funds, ${v.funds.map(f => (f.pct || 0) + '%').join(', ')}"><circle cx="80" cy="80" r="74" fill="var(--amber-tint)"/>${seg}</svg>`;
}
const pctOk = () => Math.round(totalPct() * 10) / 10 === 100;
const names = () => inv().funds.map(f => f.name).filter(Boolean);

/* ---------- Suggested funds ---------- */
/* One fund per row under column headings: name and kind, allocation, the monthly amount, the return range and the
   realistic return, then why we picked it (the advisor's own words, with key words and fund names in bold). */
const whyBox = (f, i, open) => open || !f.why
  ? `<span>Why we picked it</span><textarea data-inv="f|${i}|why" rows="${Math.min(8, Math.max(2, Math.ceil((f.why || '').length / 80)))}" placeholder="Why this fund. Use **double stars** to make words bold.">${esc(f.why)}</textarea>`
  : `<span>Why we picked it</span><p>${fmtNote(f.why, names())}</p><button class="fr-edit" data-invwhy="${i}">Edit</button>`;
function fundCard(f, i, v) {
  const lo = Number.isFinite(f.lo) ? esc(fmtIn(f.lo)) : '', hi = Number.isFinite(f.hi) ? esc(fmtIn(f.hi)) : '';
  return `<article class="fr iv-row" style="--c:${fundC(i)}">
   <div class="fr-top">
    <div class="fr-name">${fnum(i)}<div class="fr-nm"><input class="iv-name" data-inv="f|${i}|name" value="${esc(f.name)}" placeholder="Fund name" aria-label="Fund name"><input class="iv-kind" data-inv="f|${i}|kind" value="${esc(f.kind)}" placeholder="Kind, for example Flexi cap" aria-label="Kind of fund"></div></div>
    <div class="fc"><span class="fc-lab">Allocation</span><span class="iv-in">${numIn(`f|${i}|pct`, esc(fmtIn(f.pct)), 'Allocation %')}<i>%</i></span></div>
    <div class="fc"><span class="fc-lab">${v.stp ? 'Each round' : 'A month'}</span><b class="fc-amt">${money(v.stp ? roundEach(v, f) : sipEach(v, f), true)}</b>${v.stp && v.monthly ? `<small class="fc-sip">+ ${money(sipEach(v, f), true)} SIP</small>` : ''}</div>
    <div class="fc"><span class="fc-lab">Return range</span><div class="rbox">${numIn(`f|${i}|lo`, lo, 'Low end of the return range, % a year', esc(fmtIn(f.ret)))}<span class="rbox-to">–</span>${numIn(`f|${i}|hi`, hi, 'High end of the return range, % a year', esc(fmtIn(f.ret)))}<span class="rbox-pc">%</span></div></div>
    <div class="fc"><span class="fc-lab">Realistic return</span><span class="iv-in fc-real">${numIn(`f|${i}|ret`, esc(fmtIn(f.ret)), 'Realistic return, % a year')}<i>%</i></span></div>
    <button class="iv-x" data-invact="del|${i}" title="Remove this fund" aria-label="Remove this fund">×</button>
   </div>
   <div class="fr-why">${whyBox(f, i)}</div>
  </article>`;
}
const FCOLS = () => `<div class="fcols iv-cols"><span>Fund</span><span>Allocation</span><span>${inv().stp ? 'Each round' : 'A month'}</span><span>Return range</span><span>Realistic return</span><span></span></div>`;

export function invFundsView() {
  const v = inv(), p = invProject(v), tp = totalPct() || 100, eq = v.funds.every(f => f.pct === v.funds[0].pct);
  const lo = hasBand(v) ? invProject(v, 'lo').wret : null, hi = hasBand(v) ? invProject(v, 'hi').wret : null;
  if (V2()) {
    const each = v.stp ? roundEach(v, v.funds[0]) : 0;
    return head('', 'Suggested funds', '', '') +
      `<div class="m3-stats"><div class="m3-stat ring">${allocPic(v)}<div><span>${v.funds.length} funds</span><b>${eq ? fmtIn(v.funds[0].pct) + '% each' : Math.round(totalPct() * 10) / 10 + '%'}</b><small>${esc(kindsLine(v.funds))}</small></div></div>` +
      card('Realistic return', p.wret.toFixed(1) + '%', lo !== null ? `range ${lo.toFixed(1)}% – ${hi.toFixed(1)}%` : '', 'key') +
      (v.stp ? card('Each round', money(each, true), eq ? 'into each fund' : 'into fund 1') : '') +
      (v.monthly ? card('Monthly SIP', money(v.monthly, true), eq ? money(sipEach(v, v.funds[0]), true) + ' into each fund' : '') : '') +
      (pctOk() ? '' : card('Allocation', Math.round(totalPct() * 10) / 10 + '%', 'make it 100%', 'warn')) + `</div>` +
      advNoteBox('inv', 'note', v.note, false, names()) +
      `<section class="panel iv-fundlist"><div class="m3-fields">${amountFields(v)}</div>${FCOLS()}<div class="fr-list">${v.funds.map((f, i) => fundCard(f, i, v)).join('')}</div></section>` +
      (v.funds.length < MAXF ? `<p style="margin-top:12px"><button class="btn light sm" data-invact="add">Add a fund</button></p>` : '') +
      `<p class="note" style="margin-top:14px">Returns are assumptions, not promises. We review these funds with you every year.</p>`;
  }
  return head('', 'Suggested funds', lumpOnly(v) ? `Where ${money(v.lump, true)} goes.` : `Where ${money(v.monthly, true)} a month goes.`, '') +
    `<section class="panel iv-stats">${lumpOnly(v) ? '' : statIn('monthly', v.monthly, 'Monthly SIP (₹)')}${v.stp ? statIn('lump', v.lump, 'Lump sum (₹)') : ''}${stat('Funds', v.funds.length)}${stat('Allocation', Math.round(totalPct() * 10) / 10 + '%', '', pctOk() ? '' : 'Make it 100%')}${stat('Realistic return', p.wret.toFixed(1) + '%', 'iv-key')}${hasBand(v) ? stat('Return range', invProject(v, 'lo').wret.toFixed(1) + '–' + invProject(v, 'hi').wret.toFixed(1) + '%') : ''}</section>` +
    advNoteBox('inv', 'note', v.note, false, names()) +
    `<section class="panel iv-fundlist">${FCOLS()}<div class="fr-list">${v.funds.map((f, i) => fundCard(f, i, v)).join('')}</div></section>` +
    (v.funds.length < MAXF ? `<p style="margin-top:12px"><button class="btn light sm" data-invact="add">Add a fund</button></p>` : '') +
    `<p class="note" style="margin-top:14px">Returns are assumptions, not promises. We review these funds with you every year.</p>`;
}

/* ---------- Projections ---------- */
/* The value and return at the right-hand end of each line, spread out so the labels never overlap. */
const END = { xhi: 'High', hi: 'Likely high', mid: 'Realistic', lo: 'Likely low', xlo: 'Low' };
function ends(list, xe, y, floor) {
  const L = list.map(([k, v, r]) => ({ k, v, r, yv: y(v), yl: y(v) }));
  const G = L.length > 3 ? 33 : 34;
  for (let i = 1; i < L.length; i++) L[i].yl = Math.max(L[i].yl, L[i - 1].yl + G);
  for (let i = L.length - 1; i >= 0; i--) { L[i].yl = Math.min(L[i].yl, floor - 6 - (L.length - 1 - i) * G); if (i < L.length - 1) L[i].yl = Math.min(L[i].yl, L[i + 1].yl - G); }
  if (L[0] && L[0].yl < 14) { const d = 14 - L[0].yl; L.forEach(l => l.yl += d); }
  return L.map(d => `<circle cx="${xe}" cy="${d.yv.toFixed(1)}" r="4" class="iv-end ${d.k}"/><line x1="${xe + 5}" y1="${d.yv.toFixed(1)}" x2="${xe + 14}" y2="${d.yl.toFixed(1)}" class="iv-tick"/><text x="${xe + 18}" y="${(d.yl - 2).toFixed(1)}" class="iv-endv ${d.k}">${money(d.v)}</text><text x="${xe + 18}" y="${(d.yl + 13).toFixed(1)}" class="iv-endr">${END[d.k]}: ${d.r.toFixed(1)}%</text>`).join('');
}
/* wide: the desktop chart, with labels at the right; otherwise the phone chart, with the labels listed below it. */
function chart(years, band, rates, wide, ext) {
  const W = wide ? 760 : 380, H = wide ? 300 : 250, L = wide ? 64 : 50, B = 30, T = 18, R = wide ? 150 : 12, fs = wide ? '' : ' class="sm"', max = Math.max(...years.map(y => y.val), ...band.hi.map(y => y.val), ...(ext ? ext.hi.map(y => y.val) : [])) || 1, n = years.length - 1 || 1;
  const x = i => L + (W - L - R) * i / n, y = v => T + (H - T - B) * (1 - v / max);
  const line = k => years.map((d, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(d[k]).toFixed(1)}`).join('');
  const area = k => line(k) + `L${x(n)},${y(0)}L${x(0)},${y(0)}Z`;
  const ticks = [0, .5, 1].concat(wide ? [.25, .75] : []).map(t => `<line x1="${L}" x2="${W - R}" y1="${y(max * t)}" y2="${y(max * t)}" class="iv-grid"/><text x="${L - 6}" y="${y(max * t) + 4}" text-anchor="end"${fs}>${money(max * t)}</text>`).join('');
  const step = Math.max(1, Math.ceil(n / (wide ? 9 : 4))), xl = years.filter((d, i) => i === n || (i % step === 0 && n - i >= step * .6)).map(d => `<text x="${x(d.y)}" y="${H - 8}" text-anchor="middle"${fs}>${d.y ? 'Yr ' + d.y : 'Now'}</text>`).join('');
  const area2 = (b, cls) => `<path d="${b.hi.map((d, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(d.val).toFixed(1)}`).join('')}${b.lo.slice().reverse().map((d, j) => `L${x(b.lo.length - 1 - j).toFixed(1)},${y(d.val).toFixed(1)}`).join('')}Z" class="${cls}"/>`;
  const pts = [...(ext ? [['xhi', ext.hi.at(-1).val, rates.xhi]] : []), ['hi', band.hi.at(-1).val, rates.hi], ['mid', years.at(-1).val, rates.mid], ['lo', band.lo.at(-1).val, rates.lo], ...(ext ? [['xlo', ext.lo.at(-1).val, rates.xlo]] : [])];
  return `<svg class="iv-chart ${wide ? 'iv-wide' : 'iv-narrow'}" viewBox="0 0 ${W} ${H}" role="img" aria-label="Realistic value and likely range each year, against the money put in">${ticks}${ext ? area2(ext, 'iv-band2') : ''}${area2(band, 'iv-band')}<path d="${line('val')}" class="iv-l1"/><path d="${area('put')}" class="iv-a2"/><path d="${line('put')}" class="iv-l2"/>${xl}${wide ? ends(pts, x(n), y, H - B) : pts.map(([k, v]) => `<circle cx="${x(n)}" cy="${y(v).toFixed(1)}" r="3.5" class="iv-end ${k}"/>`).join('')}</svg>` +
    (wide ? '' : `<div class="iv-endlist">${pts.map(([k, v, r]) => `<div class="${k}"><span>${END[k]}</span><b>${money(v)}</b><i>${r.toFixed(1)}%</i></div>`).join('')}</div>`);
}

/* The likely range (src/engine/range75.js): the middle 75% of real rolling SIP periods, centred on the realistic line. */
export function likely(v = inv(), p = invProject(v)) {
  const tp = totalPct() || 100, plan = { monthly: v.monthly, lump: v.lump, raise: state.stepOn ? (state.step || 0) : 0 }, w = p.wret;
  const sp = spread(v.funds.map(f => ({ share: (f.pct || 0) / tp, ret: f.ret, kind: f.kind, name: f.name })), v.years, !v.monthly && v.lump > 0);
  const at = (y, d) => y ? p.years[y].val * grow(plan, y, w + d) / grow(plan, y, w) : p.years[0].val;
  const last = sp.at(-1);
  return { lo: p.years.map((_, y) => ({ y, val: at(y, y ? sp[y].dlo : 0) })), hi: p.years.map((_, y) => ({ y, val: at(y, y ? sp[y].dhi : 0) })), loR: w + last.dlo, hiR: w + last.dhi, periods: last.periods, span: last.years };
}
/* The history behind the likely range is short: say when every period starts near the 2008 crash. */
function caveat(band) {
  const [y, m] = RANGE.from.split('-').map(Number), t = y * 12 + m - 1 + band.periods - 1, last = Math.floor(t / 12) + '-' + String(t % 12 + 1).padStart(2, '0');
  return last <= '2010-12' ? ` All ${band.periods} periods start between ${monthName(RANGE.from)} and ${monthName(last)}, close to the 2008 crash, so treat the range as a guide.` : '';
}
export function invProjView() {
  const v = inv(), p = invProject(v), band = likely(v, p), X = hasBand(v) ? { lo: invProject(v, 'lo'), hi: invProject(v, 'hi') } : null, ext = X && { lo: X.lo.years, hi: X.hi.years }, rates = { mid: p.wret, lo: band.loR, hi: band.hiR, xlo: X?.lo.wret, xhi: X?.hi.wret };
  if (folds['iv-years'] === undefined) folds['iv-years'] = false;
  if (V2()) {
    const yr = 2026 + v.years;
    return head('', 'Projections', '', '') +
      `<div class="m3-stats">${card('Value in ' + yr, money(p.val), p.wret.toFixed(1) + '% a year', 'key')}${card('Likely range', `${money(band.lo.at(-1).val)} – ${money(band.hi.at(-1).val)}`, '', 'rng')}${ext ? card('Full range', `${money(X.lo.val)} – ${money(X.hi.val)}`, '', 'rng') : ''}${card('Put in', money(p.put))}</div>` +
      (pctOk() ? '' : `<p class="iv-warn">Allocation adds up to ${Math.round(totalPct() * 10) / 10}%. Make it 100% in Suggested funds.</p>`) +
      `<section class="panel"><div class="m3-fields">${field('years', v.years, 'Years')}${amountFields(v)}${v.monthly ? stepSwitch() : ''}</div>${chart(p.years, band, rates, true, ext)}${chart(p.years, band, rates, false, ext)}
       <div class="legend iv-legend"><span style="--c:var(--purple)">Realistic</span><span style="--c:rgba(134,41,236,.32)">Likely range</span>${ext ? '<span style="--c:rgba(134,41,236,.12)">Full range</span>' : ''}<span style="--c:#9b93a8">Money put in</span></div>
       <p class="note iv-method">Likely range: the middle 75% of every ${band.span}-year ${v.monthly ? 'SIP' : 'investment'} in this mix from ${monthName(RANGE.from)} to ${monthName(RANGE.to)} (${band.periods} periods), centred on the realistic return.${caveat(band)}${ext ? ' Full range: every fund at the low or high end of its range.' : ''}</p></section>` +
      `<section class="panel"><h3 class="m3-h">Fund by fund, ${yr}</h3><div class="iv-table"><div class="h"><span>Fund</span><span>Allocation</span><span>Return</span><span>Value</span></div>${p.funds.map((f, i) => `<div><span class="iv-fn">${fnum(i)}${esc(f.name || f.kind || 'Fund')}</span><span>${fmtIn(f.pct)}%</span><span>${fmtIn(f.ret)}%</span><span><b>${money(f.val)}</b></span></div>`).join('')}<div class="t"><span>Total</span><span>${Math.round(totalPct() * 10) / 10}%</span><span>${p.wret.toFixed(1)}%</span><span><b>${money(p.val)}</b></span></div></div></section>` +
      fold('iv-years', 'Year by year', '', '', `<div class="iv-table yrs"><div class="h"><span>Year</span><span>Put in</span><span>Realistic</span><span>Likely range</span></div>${p.years.slice(1).map(d => `<div><span>${2026 + d.y}</span><span>${money(d.put)}</span><span><b>${money(d.val)}</b></span><span>${money(band.lo[d.y].val)} – ${money(band.hi[d.y].val)}</span></div>`).join('')}</div>`) +
      `<p class="note" style="margin-top:14px">For education. Past markets are a guide, not a promise.</p>`;
  }
  return head('', 'Projections', lumpOnly(v) ? `What ${money(v.lump, true)} could grow to.` : `What ${money(v.monthly, true)} a month could grow to.`, '') +
    `<section class="panel iv-stats">${lumpOnly(v) ? '' : statIn('monthly', v.monthly, 'Monthly SIP (₹)')}${statIn('years', v.years, 'Timeline (years)')}${statIn('lump', v.lump, 'Lump sum (₹)')}${stat('Realistic return', p.wret.toFixed(1) + '%', 'iv-key')}<div class="iv-statfoot">${stepSwitch()}</div></section>` +
    (pctOk() ? '' : `<p class="iv-warn">Allocation adds up to ${Math.round(totalPct() * 10) / 10}%. Make it 100% in Suggested funds.</p>`) +
    `<div class="iv-tiles"><div class="iv-hero"><span>Realistic value, ${2026 + v.years}</span><b>${money(p.val)}</b></div><div><span>Likely range</span><b class="iv-rng">${money(band.lo.at(-1).val)} – ${money(band.hi.at(-1).val)}</b></div>${ext ? `<div class="iv-full"><span>Full range</span><b class="iv-rng">${money(X.lo.val)} – ${money(X.hi.val)}</b></div>` : ''}<div><span>Money put in</span><b>${money(p.put)}</b></div></div>` +
    `<section class="panel">${chart(p.years, band, rates, true, ext)}${chart(p.years, band, rates, false, ext)}
     <div class="legend iv-legend"><span style="--c:var(--purple)">Realistic</span><span style="--c:rgba(134,41,236,.32)">Likely range</span>${ext ? '<span style="--c:rgba(134,41,236,.12)">Full range</span>' : ''}<span style="--c:#9b93a8">Money put in</span></div>
     <p class="note iv-method">Likely range: the middle 75% of every ${band.span}-year ${lumpOnly(v) ? 'investment' : 'SIP'} in this mix from ${monthName(RANGE.from)} to ${monthName(RANGE.to)} (${band.periods} periods), centred on the realistic return.${caveat(band)}${ext ? ' Full range: every fund at the low or high end of its range in Suggested funds.' : ''}</p></section>` +
    `<section class="panel"><h3 class="iv-h">Fund by fund, ${2026 + v.years}</h3><div class="iv-table"><div class="h"><span>Fund</span><span>Allocation</span><span>Return</span><span>Value</span></div>${p.funds.map((f, i) => `<div><span class="iv-fn">${fnum(i)}${esc(f.name || f.kind || 'Fund')}</span><span>${fmtIn(f.pct)}%</span><span>${fmtIn(f.ret)}%</span><span><b>${money(f.val)}</b></span></div>`).join('')}<div class="t"><span>Total</span><span>${Math.round(totalPct() * 10) / 10}%</span><span>${p.wret.toFixed(1)}%</span><span><b>${money(p.val)}</b></span></div></div></section>` +
    fold('iv-years', 'Year by year', '', '', `<div class="iv-table yrs"><div class="h"><span>Year</span><span>Put in</span><span>Realistic</span><span>Likely range</span></div>${p.years.slice(1).map(d => `<div><span>${2026 + d.y}</span><span>${money(d.put)}</span><span><b>${money(d.val)}</b></span><span>${money(band.lo[d.y].val)} – ${money(band.hi[d.y].val)}</span></div>`).join('')}</div>`) +
    `<p class="note" style="margin-top:14px">Past markets are a guide, not a promise.</p>`;
}

/* ---------- Saving what is typed ---------- */
const clip = (n, lo, hi) => Math.min(hi, Math.max(lo, n));
function refocus(sel) { if (!sel) return; const n = document.querySelector(sel); if (n) { n.focus(); if (n.select && n.tagName === 'INPUT') n.select(); } }
document.addEventListener('change', e => {
  const el = e.target, k = el.dataset.inv; if (!k || !state.inv) return;
  const v = state.inv, raw = el.value, n = amt(raw), ok = Number.isFinite(n);
  const a = document.activeElement, next = a && a !== el && a.dataset?.inv ? `[data-inv="${CSS.escape(a.dataset.inv)}"]` : null;
  if (k === 'note') { v.note = raw.slice(0, 3000); persist(); setTimeout(render, 0); return; }
  if (k.startsWith('stp|') && v.stp) {
    const f = k.slice(4);
    if (f === 'fund') v.stp.fund = raw.trim().slice(0, 80) || v.stp.fund;
    else if (f === 'start') { if (/^\d{4}-\d{2}$/.test(raw)) v.stp.start = raw; }
    else if (f === 'steps' && ok) v.stp.steps = clip(Math.round(n), 1, 24);
    else if (f === 'day' && ok) v.stp.day = clip(Math.round(n), 1, 28);
    else if (f === 'ret' && ok) v.stp.ret = clip(Math.round(n * 100) / 100, 0, 20);
    persist(); render(); refocus(next); return;
  }
  if (k === 'monthly' && !raw.trim()) v.monthly = 0;
  else if (k === 'monthly' && ok) v.monthly = clip(Math.round(n), 0, 1e9);
  else if (k === 'years' && ok) v.years = clip(Math.round(n), 1, 50);
  else if (k === 'lump' && ok) v.lump = clip(Math.round(n), 0, 1e10);
  else if (k.startsWith('f|')) {
    const [, i, f] = k.split('|'), fund = v.funds[+i]; if (!fund) return;
    if (f === 'name' || f === 'kind') fund[f] = raw.trim().slice(0, 80);
    else if (f === 'why') { fund.why = raw.slice(0, 1000); persist(); setTimeout(render, 0); return; }
    else if ((f === 'lo' || f === 'hi') && !raw.trim()) delete fund[f];
    else if (ok) fund[f] = clip(Math.round(n * 100) / 100, f === 'pct' ? 0 : -50, 100);
  }
  persist(); render(); refocus(next);
});
document.addEventListener('click', e => {
  const b = e.target.closest('[data-invact]'); if (!b || !state.inv) return;
  const [act, i] = b.dataset.invact.split('|'), F = state.inv.funds;
  if (act === 'add' && F.length < MAXF) F.push({ name: '', kind: '', pct: Math.max(0, 100 - totalPct()), ret: 12, why: '' });
  if (act === 'del') { const f = F[+i]; if (f && (f.name || f.why) && !confirm('Remove ' + (f.name || 'this fund') + ' from the plan?')) return; F.splice(+i, 1); }
  persist(); render();
});

/* The greyed-out screens open as samples (made-up figures): they can be looked through, folds and tabs included,
   but nothing on them can be changed, so the client's own plan stays as it is. */
const inSample = el => el instanceof Element && el.closest('.sample-screen');
for (const type of ['change', 'input', 'submit']) document.addEventListener(type, e => { if (!inSample(e.target)) return; e.stopImmediatePropagation(); e.preventDefault(); if (type === 'change') render(); }, true);
document.addEventListener('click', e => { const b = inSample(e.target) && e.target.closest('[data-action],[data-invact],input,select,textarea,label'); if (b && !/^(popen|flowfold|fdjump)\|/.test(b.dataset.action || '')) { e.stopImmediatePropagation(); e.preventDefault(); } }, true);

/* Edit on a written reason: open it as a box to type in, right where it is */
document.addEventListener('click', e => {
  const b = e.target.closest('[data-invwhy]'); if (!b || !state.inv) return;
  const i = +b.dataset.invwhy, f = state.inv.funds[i], box = b.closest('.fr-why'); if (!f) return;
  box.innerHTML = whyBox(f, i, true); const ta = box.querySelector('textarea'); ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length);
  ta.addEventListener('blur', () => setTimeout(render, 0), { once: true });
});

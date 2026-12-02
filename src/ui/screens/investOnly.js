/* Investment-only plans (a client JSON with "investOnly": true, for example drgauravsorted): only Suggested funds and
   Projections are used, the other screens are greyed out in the side panel (src/ui/render.js).
   Everything comes from state.inv: the monthly SIP, the years, an optional lump sum today, and each fund's
   allocation %, expected return % and why we picked it. All of it is typed in on the page and saved like any change. */

import { head } from '@/ui/layout/pageHeader';
import { fold } from '@/ui/parts/folds';
import { render } from '@/ui/render';
import { folds, persist, state } from '@/ui/state/store';
import { esc } from '@/ui/utils/dom';
import { amt, fmtIn, money } from '@/ui/utils/format';

export const MAXF = 15;
const inv = () => state.inv;
const totalPct = () => inv().funds.reduce((a, f) => a + (f.pct || 0), 0);

/* Month by month: each fund gets its share of the SIP at the start of the month and grows at its own yearly return.
   The SIP rises by state.step % each year only when the yearly-raise switch is on. */
export function invProject(v = inv()) {
  const raise = state.stepOn ? (state.step || 0) / 100 : 0, tp = v.funds.reduce((a, f) => a + (f.pct || 0), 0) || 100;
  const F = v.funds.map(f => ({ ...f, share: (f.pct || 0) / tp, r: Math.pow(1 + (f.ret || 0) / 100, 1 / 12) - 1, val: 0, put: 0 }));
  F.forEach(f => { f.val = f.put = (v.lump || 0) * f.share; });
  const years = [{ y: 0, put: v.lump || 0, val: v.lump || 0, sip: v.monthly }];
  let sip = v.monthly;
  for (let y = 1; y <= v.years; y++) {
    for (let m = 0; m < 12; m++) F.forEach(f => { const add = sip * f.share; f.put += add; f.val = (f.val + add) * (1 + f.r); });
    years.push({ y, sip, put: F.reduce((a, f) => a + f.put, 0), val: F.reduce((a, f) => a + f.val, 0) });
    sip *= 1 + raise;
  }
  const end = years[years.length - 1];
  return { years, funds: F, put: end.put, val: end.val, wret: F.reduce((a, f) => a + f.share * (f.ret || 0), 0) };
}

const field = (k, val, label, suffix = '', w = '') => `<label class="iv-field ${w}"><span>${label}</span><span class="iv-in"><input data-inv="${k}" inputmode="decimal" value="${esc(fmtIn(val))}">${suffix ? `<i>${suffix}</i>` : ''}</span></label>`;
const pctNote = () => { const t = Math.round(totalPct() * 10) / 10; return t === 100 ? '<span class="positive">Adds up to 100%</span>' : `<span class="negative">Adds up to ${t}%: please make it 100%</span>`; };
const stepSwitch = () => `<label class="steptoggle iv-raise"><input type="checkbox" data-steptoggle ${state.stepOn ? 'checked' : ''}><span class="st-track"></span>Raise the SIP by ${state.step || 5}% each year</label>`;

/* ---------- Suggested funds ---------- */
/* One fund per row, like the other plans' Suggested funds: name and kind, then allocation, the monthly amount and the
   expected return in fixed columns, then why we picked it. A written reason shows as text with an Edit link. */
const whyBox = (f, i, open) => open || !f.why
  ? `<span>Why we picked it</span><textarea data-inv="f|${i}|why" rows="${Math.min(8, Math.max(2, Math.ceil((f.why || '').length / 80)))}" placeholder="Type why this fund is in the plan. It saves when you click away.">${esc(f.why)}</textarea>`
  : `<span>Why we picked it</span><p>${esc(f.why)}</p><button class="fr-edit" data-invwhy="${i}">Edit</button>`;
function fundCard(f, i, v) {
  return `<article class="fr iv-row">
   <div class="fr-top">
    <div class="fr-name"><input class="iv-name" data-inv="f|${i}|name" value="${esc(f.name)}" placeholder="Fund name" aria-label="Fund name"><input class="iv-kind" data-inv="f|${i}|kind" value="${esc(f.kind)}" placeholder="Kind of fund, for example Flexi cap" aria-label="Kind of fund"></div>
    <label class="fr-c fr-ret"><span class="iv-in"><input data-inv="f|${i}|pct" inputmode="decimal" value="${esc(fmtIn(f.pct))}" aria-label="Allocation %"><i>%</i></span><small>allocation</small></label>
    <div class="fr-c"><b>${money(v.monthly * (f.pct || 0) / 100, true)}</b><small>a month</small></div>
    <div class="fr-c fr-empty"></div>
    <label class="fr-c fr-ret"><span class="iv-in"><input data-inv="f|${i}|ret" inputmode="decimal" value="${esc(fmtIn(f.ret))}" aria-label="Expected return, % a year"><i>%</i></span><small>return a year</small></label>
    <button class="iv-x" data-invact="del|${i}" title="Remove this fund" aria-label="Remove this fund">×</button>
   </div>
   <div class="fr-why">${whyBox(f, i)}</div>
  </article>`;
}

export function invFundsView() {
  const v = inv(), p = invProject(v);
  return head('', 'Suggested funds', `Where the ${money(v.monthly, true)} a month goes. Set each fund’s share and the return you expect from it; Projections uses these figures.`, '') +
    `<section class="panel iv-top">${field('monthly', v.monthly, 'Monthly SIP', '₹ a month', 'wide')}<div class="iv-calc"><span>Funds</span><b>${v.funds.length}</b></div><div class="iv-calc"><span>Allocation</span><b>${Math.round(totalPct() * 10) / 10}%</b>${pctNote()}</div><div class="iv-calc"><span>Expected return, overall</span><b>${p.wret.toFixed(1)}% a year</b><small>weighted by allocation</small></div></section>` +
    `<details class="fd-more"><summary>What this money is for, and why these kinds of funds</summary><div class="fd-purpose"><div><span class="fd-label">What it is for</span><p>Long-term wealth: money you will not need for about ${v.years} years, invested every month by SIP.</p></div><div><span class="fd-label">Why this kind of fund</span><p>Over 10 years and more, shares have grown faster than anything else, and there is time to ride out the falls. Spreading across company sizes and fund styles means no single fund decides the outcome.</p></div></div></details>` +
    `<section class="panel"><div class="fr-list">${v.funds.map((f, i) => fundCard(f, i, v)).join('')}</div></section>` +
    (v.funds.length < MAXF ? `<p style="margin-top:12px"><button class="btn light sm" data-invact="add">Add a fund</button></p>` : '') +
    `<p class="note" style="margin-top:14px">Expected returns are assumptions, not promises. Past returns don’t promise future ones; we review these funds with you every year.</p>`;
}

/* ---------- Projections ---------- */
function chart(years) {
  const W = 720, H = 260, L = 64, B = 30, T = 14, R = 12, max = Math.max(...years.map(y => y.val)) || 1, n = years.length - 1 || 1;
  const x = i => L + (W - L - R) * i / n, y = v => T + (H - T - B) * (1 - v / max);
  const line = k => years.map((d, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(d[k]).toFixed(1)}`).join('');
  const area = k => line(k) + `L${x(n)},${y(0)}L${x(0)},${y(0)}Z`;
  const ticks = [0, .25, .5, .75, 1].map(t => `<line x1="${L}" x2="${W - R}" y1="${y(max * t)}" y2="${y(max * t)}" class="iv-grid"/><text x="${L - 8}" y="${y(max * t) + 4}" text-anchor="end">${money(max * t)}</text>`).join('');
  const step = Math.max(1, Math.ceil(n / 9)), xl = years.filter((d, i) => i % step === 0 || i === n).map(d => `<text x="${x(d.y)}" y="${H - 8}" text-anchor="middle">${d.y ? 'Yr ' + d.y : 'Now'}</text>`).join('');
  return `<svg class="iv-chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Value of the investments each year against the money put in">${ticks}<path d="${area('val')}" class="iv-a1"/><path d="${line('val')}" class="iv-l1"/><path d="${area('put')}" class="iv-a2"/><path d="${line('put')}" class="iv-l2"/>${xl}</svg>
   <div class="legend iv-legend"><span style="--c:var(--purple)">Likely value</span><span style="--c:#9b93a8">Money put in</span></div>`;
}

export function invProjView() {
  const v = inv(), p = invProject(v), gain = p.val - p.put;
  if (folds['iv-years'] === undefined) folds['iv-years'] = false;
  return head('', 'Projections', `What ${money(v.monthly, true)} a month could grow to, using the allocation and expected return of each fund in Suggested funds.`, '') +
    `<section class="panel iv-top">${field('monthly', v.monthly, 'Monthly SIP', '₹ a month', 'wide')}${field('years', v.years, 'Timeline', 'years')}${field('lump', v.lump, 'Lump sum today', '₹', 'wide')}<div class="iv-calc"><span>Expected return, overall</span><b>${p.wret.toFixed(1)}% a year</b><small>from Suggested funds</small></div>${stepSwitch()}</section>` +
    (Math.round(totalPct() * 10) / 10 !== 100 ? `<p class="iv-warn">The allocation adds up to ${Math.round(totalPct() * 10) / 10}%, not 100%. Each fund is scaled to its share of the total until it is fixed in Suggested funds.</p>` : '') +
    `<div class="iv-tiles"><div><span>In ${v.years} years, likely value</span><b>${money(p.val)}</b><small>in ${2026 + v.years}</small></div><div><span>Money put in</span><b>${money(p.put)}</b><small>${state.stepOn ? 'with the yearly raise' : money(v.monthly, true) + ' × ' + v.years * 12 + ' months' + (v.lump ? ' + lump sum' : '')}</small></div><div><span>Growth</span><b class="positive">${money(gain)}</b><small>${p.put ? (p.val / p.put).toFixed(1) + '× the money put in' : ''}</small></div></div>` +
    `<section class="panel">${chart(p.years)}</section>` +
    `<section class="panel"><h3 class="iv-h">Fund by fund, after ${v.years} years</h3><div class="iv-table"><div class="h"><span>Fund</span><span>Allocation</span><span>Return</span><span>Put in</span><span>Likely value</span></div>${p.funds.map(f => `<div><span>${esc(f.name || f.kind || 'Fund')}<small>${f.name ? esc(f.kind) : ''}</small></span><span>${fmtIn(f.pct)}%</span><span>${fmtIn(f.ret)}%</span><span>${money(f.put)}</span><span><b>${money(f.val)}</b></span></div>`).join('')}<div class="t"><span>Total</span><span>${Math.round(totalPct() * 10) / 10}%</span><span>${p.wret.toFixed(1)}%</span><span>${money(p.put)}</span><span><b>${money(p.val)}</b></span></div></div></section>` +
    fold('iv-years', 'Year by year', 'what is put in and what it could be worth', '', `<div class="iv-table yrs"><div class="h"><span>Year</span><span>SIP a month</span><span>Put in so far</span><span>Likely value</span></div>${p.years.slice(1).map(d => `<div><span>${d.y} (${2026 + d.y})</span><span>${money(d.sip, true)}</span><span>${money(d.put)}</span><span><b>${money(d.val)}</b></span></div>`).join('')}</div>`) +
    `<p class="note" style="margin-top:14px">Returns are assumed to be steady every year; real returns go up and down, so treat this as a guide. Before tax and costs not already in the fund’s returns.</p>`;
}

/* ---------- Saving what is typed ---------- */
const clip = (n, lo, hi) => Math.min(hi, Math.max(lo, n));
function refocus(sel) { if (!sel) return; const n = document.querySelector(sel); if (n) { n.focus(); if (n.select && n.tagName === 'INPUT') n.select(); } }
document.addEventListener('change', e => {
  const el = e.target, k = el.dataset.inv; if (!k || !state.inv) return;
  const v = state.inv, raw = el.value, n = amt(raw), ok = Number.isFinite(n);
  const a = document.activeElement, next = a && a !== el && a.dataset?.inv ? `[data-inv="${CSS.escape(a.dataset.inv)}"]` : null;
  if (k === 'monthly' && ok) v.monthly = clip(Math.round(n), 0, 1e9);
  else if (k === 'years' && ok) v.years = clip(Math.round(n), 1, 50);
  else if (k === 'lump' && ok) v.lump = clip(Math.round(n), 0, 1e10);
  else if (k.startsWith('f|')) {
    const [, i, f] = k.split('|'), fund = v.funds[+i]; if (!fund) return;
    if (f === 'name' || f === 'kind') fund[f] = raw.trim().slice(0, 80);
    else if (f === 'why') { fund.why = raw.slice(0, 1000); persist(); setTimeout(render, 0); return; }
    else if (ok) fund[f] = clip(Math.round(n * 100) / 100, f === 'ret' ? -50 : 0, 100);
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

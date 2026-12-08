/* Next steps (investment-only plans whose client file has inv.stp): how a lump sum reaches the funds.
   The lump sum is bought into a liquid fund, then moved into the funds in equal monthly rounds. Each round is a
   redemption from the liquid fund and, once the money is in the bank, a one-time purchase of each fund: an STP
   (automatic transfer) only works between schemes of the same fund house, so it can't be used across fund houses.
   Drawn as a flow chart, then as the steps of the sample2 design: white boxes on one dotted thread
   (SortMomey/home/sample2/DESIGN-HANDOFF.md section 5.8), in one-screen pages (section 6.1). */

import { fmtNote, fnum } from '@/ui/parts/advNote';
import { invProject, likely } from '@/ui/screens/investOnly';
import { state } from '@/ui/state/store';
import { esc } from '@/ui/utils/dom';
import { fmtIn, money } from '@/ui/utils/format';

const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const addM = (ym, k) => { const [y, m] = ym.split('-').map(Number), t = y * 12 + m - 1 + k; return [Math.floor(t / 12), t % 12]; };
const weekend = d => d.getUTCDay() === 0 || d.getUTCDay() === 6;
/* round k: the redemption on the plan's day of the month (moved to Monday if it falls on a weekend),
   and the purchase on the next working day, when the money is in the bank. Bank holidays can move both by a day. */
function round(stp, k) {
  const [y, m] = addM(stp.start, k), r = new Date(Date.UTC(y, m, stp.day || 5));
  while (weekend(r)) r.setUTCDate(r.getUTCDate() + 1);
  const b = new Date(r); do b.setUTCDate(b.getUTCDate() + 1); while (weekend(b));
  return { redeem: r, buy: b };
}
const day = d => d.getUTCDate() + ' ' + MON[d.getUTCMonth()];
const dayY = d => day(d) + ' ' + d.getUTCFullYear();
const r1 = n => money(Math.round(n / 100) * 100, true);
const lakh = n => n % 100000 === 0 ? '₹' + n / 100000 + ' lakh' : money(n, true);
const fundsName = f => f.name || f.kind || 'Fund';

/* Drawings in the sample2 style: one 3px line, one soft circle behind (handoff section 7). The vault and the
   relaxed person come from the sample2 library; the calendar is drawn the same way. */
const draw = {
  park: `<svg  viewBox="0 0 160 160" aria-hidden="true"><circle cx="80" cy="84" r="62" fill="var(--tint2)"/><g fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><rect x="34" y="44" width="92" height="80" rx="10"/><circle cx="80" cy="84" r="16"/><path d="M80 68v6M80 94v6M64 84h6M90 84h6"/><path d="M44 124v8M116 124v8"/></g></svg>`,
  rounds: `<svg viewBox="0 0 160 160" aria-hidden="true"><circle cx="80" cy="84" r="62" fill="var(--tint2)"/><g fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><rect x="34" y="42" width="92" height="84" rx="10"/><path d="M34 64h92M56 32v18M104 32v18"/><path d="M52 84h10M75 84h10M98 84h10M52 104h10M75 104h10"/></g><path d="M98 108l5 5 9-11" fill="none" stroke="var(--peb)" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  sorted: `<svg class="ns-toon" viewBox="0 0 360 380" role="img" aria-label="A relaxed person with a cup of tea"> <circle cx="190" cy="196" r="150" fill="var(--tint2)"/> <g fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"> <path d="M70 372c8-52 44-78 92-82v-18c-34-12-56-44-56-82 0-52 34-88 78-88s78 36 78 88c0 38-22 70-56 82v18c48 4 84 30 92 82"/> <path d="M116 150c8-40 64-58 106-36 14 8 22 20 26 34"/><path d="M150 116c10 14 32 20 56 14"/> <path d="M144 168q10-9 20 0"/><path d="M200 168q10-9 20 0"/> <path d="M142 148q11-6 22 0"/><path d="M198 148q11-6 22 0"/> <path d="M160 206q22 18 44 0"/> <path d="M118 372c4-26 22-42 46-46 14-2 24-2 32-2"/> <path d="M196 306h52v36c0 12-8 20-20 20h-12c-12 0-20-8-20-20z"/><path d="M248 316c14 0 14 22 0 22"/> <path d="M212 292c-6-8 6-12 0-20"/><path d="M230 292c-6-8 6-12 0-20"/> </g> </svg>`
};

/* The flow chart: bank → liquid fund → the monthly rounds → the funds (top to bottom on phones). */
function flow(v, stp, F, each, R) {
  const equal = F.every(f => Math.abs(f.share - F[0].share) < 1e-9);
  return `<div class="nsf nosip" role="img" aria-label="${esc(lakh(v.lump))} is bought into ${esc(stp.fund)}; then ${stp.steps} times, a month apart, ${esc(r1(each))} is redeemed and the next working day bought into the ${F.length} funds">
    <div class="nsf-box nsf-bank1"><span class="nsf-k">Today</span><b>Your bank</b><em>${money(v.lump, true)}</em></div>
    <div class="nsf-a nsf-a1"><span>Buy once</span></div>
    <div class="nsf-box nsf-liquid"><span class="nsf-k">Parked</span><b>${esc(stp.fund)}</b><em>about ${fmtIn(stp.ret)}% a year</em></div>
    <div class="nsf-a nsf-a2"><span>Redeem monthly</span></div>
    <ol class="nsf-steps">${R.map((r, i) => `<li><span>${i + 1}</span>${dayY(r.redeem)}<b>${r1(each)}</b></li>`).join('')}</ol>
    <div class="nsf-a nsf-a3"><span>Buy next day</span></div>
    <div class="nsf-funds"><span class="nsf-k">Each round buys</span>${F.map((f, i) => `<div class="nsf-f">${fnum(i)}<b>${esc(fundsName(f))}</b><span><em>${r1(each * f.share)}</em> a round</span><span><em>${r1(v.lump * f.share)}</em> in all</span></div>`).join('')}</div>
  </div>
  <p class="nsf-foot"><b>Not an STP.</b> An STP only moves money within one fund house. Here, each round is a redemption, then a purchase${equal ? ` of ${r1(each * F[0].share)} in each fund` : ''}.</p>`;
}

const box = (cls, peb, tint, num, tag, line, callout, pts, extra = '', pic = '') => `<div class="pbox ${cls}" style="--peb:${peb};--tint2:${tint}"><span class="pnode" aria-hidden="true"></span>
  <div class="pgrid"><div>
   <div class="phead"><span class="pnum">${num}</span><span class="ptag-name">${tag}</span></div>
   <h2 class="pline">${line}</h2>
   ${callout}
   ${pts.length ? `<ul class="pts">${pts.map(p => `<li>${p}</li>`).join('')}</ul>` : ''}
   ${extra}
  </div>${pic ? `<div class="pvis">${pic}</div>` : ''}</div></div>`;
const callout = (b, s, cls = '') => `<div class="callout"><b class="${cls}">${b}</b>${s ? `<span>${s}</span>` : ''}</div>`;

export function nextView() {
  const v = state.inv, stp = v?.stp;
  if (!stp) return '<section class="panel"><p class="note">No next steps in this plan.</p></section>';
  const p = invProject(v), band = likely(v, p), tp = v.funds.reduce((a, f) => a + (f.pct || 0), 0) || 100;
  const F = v.funds.map(f => ({ ...f, share: (f.pct || 0) / tp })), each = v.lump / stp.steps;
  const R = Array.from({ length: stp.steps }, (_, k) => round(stp, k)), first = R[0], last = R[R.length - 1];
  // the liquid fund's gain: each round has waited about one more month; taxed at the slab rate when redeemed
  const gain = R.reduce((a, r, k) => a + each * (Math.pow(1 + stp.ret / 100, (k + 1) / 12) - 1), 0);
  const done = state.done || {};
  const rows = R.map((r, k) => { const id = 'stp-round-' + (k + 1); return `<label class="ns-round"><input type="checkbox" data-done="${id}" ${done[id] ? 'checked' : ''}><span class="ns-rn">${k + 1}</span><span><b>${day(r.redeem)}</b> redeem ${r1(each)}</span><span><b>${day(r.buy)}</b> buy ${r1(each * F[0].share)} × ${F.length}</span></label>`; }).join('');
  return `<div class="ns">
  <section class="screen-page ns-p1">
   <div class="ns-head"><p class="kicker">Next steps</p><h1>Moving ${lakh(v.lump)} into your funds</h1><p class="sub">Parked first, then invested in ${stp.steps} monthly rounds.</p></div>
   <section class="panel ns-flowpanel">${flow(v, stp, F, each, R)}</section>
  </section>
  <div class="stitched" id="stitched">
   <section class="screen-page"><div class="pstack">
   ${box('', 'var(--amber)', '#fdeedb', 'Step 1', 'Today', `Buy ${lakh(v.lump)} of ${esc(stp.fund)}.`,
      callout(money(v.lump, true) + ', one purchase', 'earns about ' + fmtIn(stp.ret) + '% a year while it waits'),
      ['<strong>Very low risk</strong>: it lends for up to 91 days only', `<strong>No exit load after 7 days</strong>, so the first round on ${day(first.redeem)} costs nothing`], '', draw.park)}
   ${box('flip', 'var(--cyan)', '#e3f1f8', 'Step 2', day(first.redeem) + ' to ' + dayY(last.buy), `Each month: redeem ${r1(each).replace(',00,000', ' lakh')}, then buy the ${F.length} funds.`,
      callout('Fully invested by ' + dayY(last.buy), `${stp.steps} rounds of ${r1(each)}`),
      ['<strong>Day 1:</strong> redeem from the liquid fund. The money reaches your bank the next working day', '<strong>Day 2:</strong> buy each fund once, as a one-time purchase'],
      `<div class="pacts"><details class="x"><summary>Why not an STP</summary><div class="xbody">An STP moves money automatically, but only between funds of the same fund house. ${esc(stp.fund)} and the ${F.length} funds are with different fund houses, so each round is a redemption, then a purchase.</div></details><details class="x"><summary>Why in rounds</summary><div class="xbody">Markets are high right now. Buying all at once would buy everything at today’s prices; ${stp.steps} monthly rounds spread the buying price, and the money waiting still earns. Past returns don’t guarantee future results.</div></details></div>`, draw.rounds)}
   </div></section>
   <section class="screen-page"><div class="pstack">
   ${box('', 'var(--purple)', '#ece6f8', 'Checklist', 'Tick each round', `Your ${stp.steps} rounds`, '', [],
      `<div class="ns-rounds">${rows}</div>
       ${callout('Tax: about ' + r1(gain) + ' of gain', 'the liquid fund’s gain is added to your income and taxed at your slab rate')}
       <p class="ns-small">Dates move to the next working day around weekends and bank holidays.</p>`)}
   </div></section>
   <section class="screen-page"><div class="pstack">
   <div class="pbox last ns-last" style="--tint2:#e6f9fd"><div class="pgrid"><div>
     <p class="kicker">Your money, sorted.</p>
     <div class="ns-sum"><div><span>Invested by</span><b>${dayY(last.buy)}</b></div><div><span>Value in ${2026 + v.years}</span><b class="gain">${money(p.val)}</b></div><div><span>Likely range</span><b>${money(band.lo.at(-1).val)} – ${money(band.hi.at(-1).val)}</b></div></div>
     <div class="pacts"><button class="btn sm arrow" data-view="proj">See Projections</button><button class="btn light sm arrow" data-view="funds">See the funds</button></div>
   </div><div class="pvis ns-sorted">${draw.sorted}</div></div></div>
   </div></section>
  </div>
  ${v.note ? `<div class="adv"><span class="adv-h">Advisor’s note</span><p>${fmtNote(v.note, v.funds.map(f => f.name))}</p></div>` : ''}
  <details class="x ns-edit"><summary>Change the amounts</summary><div class="xbody ns-form">
    <label><span>Lump sum (₹)</span><input data-inv="lump" inputmode="decimal" value="${esc(fmtIn(v.lump))}"></label>
    <label><span>Rounds</span><input data-inv="stp|steps" inputmode="numeric" value="${stp.steps}"></label>
    <label><span>First round</span><input data-inv="stp|start" type="month" value="${stp.start}"></label>
    <label><span>Day of the month</span><input data-inv="stp|day" inputmode="numeric" value="${stp.day || 5}"></label>
    <label><span>Liquid fund</span><input data-inv="stp|fund" value="${esc(stp.fund)}"></label>
    <label><span>Liquid fund return (%)</span><input data-inv="stp|ret" inputmode="decimal" value="${esc(fmtIn(stp.ret))}"></label>
  </div></details>
  <p class="note" style="margin-top:16px">For education. Past returns don’t guarantee future results; we go through the plan together before you act.</p>
  </div>`;
}

/* The dotted thread: measured from the first step's dot to the final box, after every render and on resize. */
export function drawThread() {
  const st = document.getElementById('stitched'); if (!st) return;
  if (!st._ro && 'ResizeObserver' in window) { st._ro = new ResizeObserver(() => drawThread()); st._ro.observe(st); }
  const nodes = st.querySelectorAll('.pnode'), end = st.querySelector('.pbox.last'), b0 = st.querySelector('.pbox');
  if (!nodes.length || !end) return;
  const B = st.getBoundingClientRect(), n = nodes[0].getBoundingClientRect(), e = end.getBoundingClientRect(), b = b0.getBoundingClientRect();
  const y0 = n.top + n.height / 2 - B.top, y1 = e.top + e.height / 2 - B.top;
  st.style.setProperty('--tx', (b.left - B.left) + 'px'); st.style.setProperty('--t0', y0 + 'px'); st.style.setProperty('--th', (y1 - y0) + 'px');
}
if (typeof window !== 'undefined') {
  addEventListener('resize', drawThread);
  if (document.fonts) document.fonts.ready.then(drawThread);
  document.addEventListener('toggle', () => setTimeout(drawThread, 30), true);
}

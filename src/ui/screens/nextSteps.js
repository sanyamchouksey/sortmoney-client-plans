/* Next steps (investment-only plans whose client file has inv.stp): how a lump sum reaches the funds.
   The lump sum is parked in a liquid fund, then moved into the same funds as the SIP in equal monthly steps,
   while the monthly SIP runs alongside. Drawn as a flow diagram, then as the linked steps of the sample2 design
   (white boxes on one dotted thread, SortMomey/home/sample2/DESIGN-HANDOFF.md section 5.8). */

import { fmtNote, fnum } from '@/ui/parts/advNote';
import { invProject, likely } from '@/ui/screens/investOnly';
import { state } from '@/ui/state/store';
import { esc } from '@/ui/utils/dom';
import { fmtIn, money } from '@/ui/utils/format';

const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const FULL = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const addM = (ym, k) => { const [y, m] = ym.split('-').map(Number), t = y * 12 + m - 1 + k; return [Math.floor(t / 12), t % 12]; };
const short = (ym, k) => { const [y, m] = addM(ym, k); return MON[m] + ' ' + y; };
const long = (ym, k) => { const [y, m] = addM(ym, k); return FULL[m] + ' ' + y; };
const r1 = n => money(Math.round(n / 100) * 100, true);
const lakh = n => n % 100000 === 0 ? '₹' + n / 100000 + ' lakh' : money(n, true);

/* Simple line drawings (sample2 style: 3px strokes in a 160×160 box, one soft circle behind, no faces needed). */
const draw = {
  park: `<svg viewBox="0 0 160 160" aria-hidden="true"><circle cx="82" cy="86" r="60" fill="var(--tint2)"/><g fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M30 62l38-22 38 22"/><path d="M34 62h68M40 66v34M56 66v34M80 66v34M96 66v34M32 104h72"/><path d="M110 92h22v44h-22z"/><path d="M110 108q11 6 22 0"/><path d="M104 84l10 6-10 6" stroke="var(--peb)"/></g></svg>`,
  steps: `<svg viewBox="0 0 160 160" aria-hidden="true"><circle cx="82" cy="86" r="60" fill="var(--tint2)"/><g fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M26 128h22v-18h22v-18h22v-18h22v-18h22"/><path d="M26 128h110"/></g><g fill="var(--peb)"><circle cx="37" cy="120" r="5"/><circle cx="59" cy="102" r="5"/><circle cx="81" cy="84" r="5"/><circle cx="103" cy="66" r="5"/><circle cx="125" cy="48" r="5"/></g></svg>`,
  sip: `<svg viewBox="0 0 160 160" aria-hidden="true"><circle cx="82" cy="86" r="60" fill="var(--tint2)"/><g fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><rect x="36" y="44" width="88" height="80"/><path d="M36 64h88M56 34v18M104 34v18"/><path d="M54 84h8M76 84h8M98 84h8M54 104h8M76 104h8"/></g><path d="M98 104a8 8 0 1 0 8-8" fill="none" stroke="var(--peb)" stroke-width="3" stroke-linecap="round"/><path d="M104 92l3 4-4 3" fill="none" stroke="var(--peb)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>`
};

/* The flow diagram: lump sum → liquid fund → monthly steps, and the SIP, both into the same numbered funds. */
function flow(v, stp, F, each) {
  const steps = Array.from({ length: stp.steps }, (_, i) => `<li><span>${i + 1}</span>${short(stp.start, i)}<b>${r1(each)}</b></li>`).join('');
  const sip = v.monthly > 0, equal = F.every(f => Math.abs(f.share - F[0].share) < 1e-9);
  return `<div class="nsf${sip ? '' : ' nosip'}" role="img" aria-label="${esc(lakh(v.lump))} moves to ${esc(stp.fund)}, then into the ${F.length} funds in ${stp.steps} monthly steps of ${esc(r1(each))}${sip ? `; a SIP of ${esc(money(v.monthly, true))} a month goes into the same funds` : ''}">
    <div class="nsf-box nsf-bank1"><span class="nsf-k">Today</span><b>Your bank</b><em>${money(v.lump, true)}</em></div>
    <div class="nsf-a nsf-a1"><span>All ${lakh(v.lump)}</span></div>
    <div class="nsf-box nsf-liquid"><span class="nsf-k">Parked</span><b>${esc(stp.fund)}</b><em>about ${fmtIn(stp.ret)}% a year</em></div>
    <div class="nsf-a nsf-a2"><span>${r1(each).replace(',00,000', ' lakh')} a month</span></div>
    <ol class="nsf-steps">${steps}</ol>
    <div class="nsf-a nsf-a3"><span>${equal ? r1(each * F[0].share) + ' each' : 'By allocation'}</span></div>
    ${sip ? `<div class="nsf-box nsf-bank2"><span class="nsf-k">Every month</span><b>Your bank</b><em>${money(v.monthly, true)} SIP</em></div>
    <div class="nsf-a nsf-a4"><span>SIP from ${short(stp.start, 0)}</span></div>` : ''}
    <div class="nsf-funds"><span class="nsf-k">Your ${F.length} funds</span>${F.map((f, i) => `<div class="nsf-f">${fnum(i)}<b>${esc(f.name || f.kind || 'Fund ' + (i + 1))}</b><span><em>${r1(each * f.share)}</em> a step</span><span><em>${sip ? r1(v.monthly * f.share) : r1(v.lump * f.share)}</em> ${sip ? 'a month' : 'in all'}</span></div>`).join('')}</div>
  </div>`;
}

const box = (cls, peb, tint, num, tag, line, callout, pts, extra = '', pic = '') => `<div class="pbox ${cls}" style="--peb:${peb};--tint2:${tint}"><span class="pnode" aria-hidden="true"></span>
  <div class="pgrid"><div>
   <div class="phead"><span class="pnum">${num}</span><span class="ptag-name">${tag}</span></div>
   <h2 class="pline">${line}</h2>
   ${callout}
   <ul class="pts">${pts.map(p => `<li>${p}</li>`).join('')}</ul>
   ${extra}
  </div>${pic ? `<div class="pvis">${pic}</div>` : ''}</div></div>`;
const callout = (b, s, cls = '') => `<div class="callout"><b class="${cls}">${b}</b><span>${s}</span></div>`;

export function nextView() {
  const v = state.inv, stp = v?.stp;
  if (!stp) return '<section class="panel"><p class="note">No next steps in this plan.</p></section>';
  const p = invProject(v), band = likely(v, p), tp = v.funds.reduce((a, f) => a + (f.pct || 0), 0) || 100;
  const F = v.funds.map(f => ({ ...f, share: (f.pct || 0) / tp })), each = v.lump / stp.steps, end = short(stp.start, stp.steps - 1);
  const equal = F.every(f => Math.abs(f.share - F[0].share) < 1e-9);
  const table = `<details class="x"><summary>Month by month</summary><div class="xbody"><div class="ns-table" style="--n:${F.length}"><div class="h"><span>Step</span>${F.map((f, i) => `<span>${fnum(i)}</span>`).join('')}<span>Total</span></div>${Array.from({ length: stp.steps }, (_, s) => `<div><span>${short(stp.start, s)}</span>${F.map(f => `<span>${r1(each * f.share)}</span>`).join('')}<span><b>${r1(each)}</b></span></div>`).join('')}</div></div></details>`;
  const why = `<details class="x"><summary>Why in steps</summary><div class="xbody">Markets are high right now. Putting ${lakh(v.lump)} in on one day would buy everything at today’s prices. Moving it in ${stp.steps} monthly steps spreads the buying over ${stp.steps} months: if prices fall in that time, the later steps buy cheaper. The money still waiting earns liquid-fund returns. Past returns don’t guarantee future results.</div></details>`;
  return `<div class="ns-head"><p class="kicker">Next steps</p><h1>Moving ${lakh(v.lump)} into your funds</h1><p class="sub">${v.monthly > 0 ? 'Three steps. After that, it runs on its own.' : 'Two steps, and it is fully invested.'}</p></div>
  <section class="panel ns-flowpanel">${flow(v, stp, F, each)}</section>
  <div class="stitched" id="stitched"><div class="pstack">
   ${box('', 'var(--amber)', '#fdeedb', 'Step 1', 'Today', `Park ${lakh(v.lump)} in ${esc(stp.fund)}.`,
      callout(money(v.lump, true) + ' parked', 'earns about ' + fmtIn(stp.ret) + '% a year while it waits'),
      ['<strong>Very low risk</strong>: it lends for up to 91 days only', 'Can come back to your bank <strong>the next working day</strong>'], '', draw.park)}
   ${box('flip', 'var(--cyan)', '#e3f1f8', 'Step 2', short(stp.start, 0) + ' to ' + end, `Move ${r1(each)} a month, for ${stp.steps} months.`,
      callout('Fully invested by ' + long(stp.start, stp.steps - 1), equal ? `${r1(each * F[0].share)} into each of the ${F.length} funds, every step` : stp.steps + ' equal steps out of the liquid fund'),
      ['If prices fall in these months, <strong>later steps buy cheaper</strong>', 'Set up once as a <strong>monthly transfer (STP)</strong> from the liquid fund'],
      `<div class="pacts">${table}${why}</div>`, draw.steps)}
   ${v.monthly > 0 ? box('', 'var(--purple)', '#ece6f8', 'Step 3', 'From ' + short(stp.start, 0), `${money(v.monthly, true)} SIP every month, into the same funds.`,
      callout(money(v.monthly, true) + ' a month', equal ? `split the same way: ${r1(v.monthly * F[0].share)} a fund` : 'split the same way, by your allocation'),
      ['Runs <strong>automatically</strong> on a fixed date each month', `Keep it going through ups and downs, for <strong>${v.years} years</strong>`], '', draw.sip) : ''}
   <div class="pbox last ns-last"><div>
     <p class="kicker">Your money, sorted.</p>
     <div class="ns-sum"><div><span>Realistic value, ${2026 + v.years}</span><b class="gain">${money(p.val)}</b></div><div><span>Likely range</span><b>${money(band.lo.at(-1).val)} – ${money(band.hi.at(-1).val)}</b></div><div><span>Money put in</span><b>${money(p.put)}</b></div></div>
     <div class="pacts"><button class="btn sm arrow" data-view="proj">See Projections</button><button class="btn light sm arrow" data-view="funds">See the funds</button></div>
   </div></div>
  </div></div>
  ${v.note ? `<div class="adv"><span class="adv-h">Advisor’s note</span><p>${fmtNote(v.note, v.funds.map(f => f.name))}</p></div>` : ''}
  <details class="x ns-edit"><summary>Change the amounts</summary><div class="xbody ns-form">
    <label><span>Lump sum (₹)</span><input data-inv="lump" inputmode="decimal" value="${esc(fmtIn(v.lump))}"></label>
    <label><span>Steps</span><input data-inv="stp|steps" inputmode="numeric" value="${stp.steps}"></label>
    <label><span>First step</span><input data-inv="stp|start" type="month" value="${stp.start}"></label>
    <label><span>Liquid fund</span><input data-inv="stp|fund" value="${esc(stp.fund)}"></label>
    <label><span>Liquid fund return (%)</span><input data-inv="stp|ret" inputmode="decimal" value="${esc(fmtIn(stp.ret))}"></label>
    <label><span>Monthly SIP (₹)</span><input data-inv="monthly" inputmode="decimal" value="${esc(fmtIn(v.monthly))}"></label>
  </div></details>
  <p class="note" style="margin-top:16px">Past returns don’t guarantee future results. This plan is for education; we go through it together before you act.</p>`;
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

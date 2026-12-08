/* Next steps (investment-only plans whose client file has inv.stp): how a lump sum reaches the funds.
   The lump sum is bought into a liquid fund, then moved into the funds in equal monthly rounds. Each round is a
   redemption from the liquid fund and, once the money is in the bank, a one-time purchase of each fund: an STP
   (automatic transfer) only works between schemes of the same fund house, so it can't be used across fund houses.
   The screen is only what to do next: one flow chart of how the money moves, then a dated checklist.
   A monthly SIP can be added here too; it goes into the same funds every month. */

import { fnum } from '@/ui/parts/advNote';
import { field } from '@/ui/screens/investOnly';
import { head } from '@/ui/layout/pageHeader';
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
const r1 = n => money(Math.round(n / 100) * 100, true);
const fundsName = f => f.name || f.kind || 'Fund';

const span = (a, b) => MON[a.getUTCMonth()] + (a.getUTCFullYear() !== b.getUTCFullYear() ? ' ' + a.getUTCFullYear() : '') + ' – ' + MON[b.getUTCMonth()] + ' ' + b.getUTCFullYear();

/* The flow chart: bank → liquid fund → one redemption a month → the funds (a fan, one arrow to each fund).
   With a SIP, a second lane runs from the bank into the same funds every month. Top to bottom on phones. */
function flow(v, stp, F, each, R) {
  const sip = v.monthly > 0;
  return `<div class="nsf ${sip ? 'sip' : ''}" role="img" aria-label="${esc(money(v.lump, true))} is bought into ${esc(stp.fund)}; then each month for ${stp.steps} months ${esc(r1(each))} is redeemed and the next working day bought into the ${F.length} funds${sip ? `; a SIP of ${esc(money(v.monthly, true))} a month also goes into the same funds` : ''}">
    <div class="nsf-box nsf-bank"><span class="nsf-k">Your bank</span><b>${money(v.lump, true)}</b></div>
    <div class="nsf-a nsf-a1"><span>Buy once</span></div>
    <div class="nsf-box nsf-liquid"><span class="nsf-k">Liquid fund</span><b>${esc(stp.fund)}</b><small>about ${fmtIn(stp.ret)}% a year</small></div>
    <div class="nsf-a nsf-a2"><span>Redeem monthly</span></div>
    <div class="nsf-box nsf-round"><span class="nsf-k">Each month, ${stp.steps}×</span><b>${r1(each)}</b><small>${span(R[0].redeem, R.at(-1).redeem)}</small></div>
    <div class="nsf-a nsf-a3"><span>Buy next day</span></div>
    <ol class="nsf-fan">${F.map((f, i) => `<li>${fnum(i)}<b>${esc(fundsName(f))}</b><em>${r1(each * f.share)}${sip ? `<small>+ ${r1(v.monthly * f.share)} SIP</small>` : ''}</em></li>`).join('')}</ol>
    ${sip ? `<div class="nsf-box nsf-sip"><span class="nsf-k">Your bank, every month</span><b>${money(v.monthly, true)}</b></div><div class="nsf-a nsf-a4"><span>SIP into the same funds</span></div>` : ''}
  </div>`;
}

export function nextView() {
  const v = state.inv, stp = v?.stp;
  if (!stp) return '<section class="panel"><p class="note">No next steps in this plan.</p></section>';
  const tp = v.funds.reduce((a, f) => a + (f.pct || 0), 0) || 100;
  const F = v.funds.map(f => ({ ...f, share: (f.pct || 0) / tp })), each = v.lump / stp.steps;
  const equal = F.every(f => Math.abs(f.share - F[0].share) < 1e-9);
  const R = Array.from({ length: stp.steps }, (_, k) => round(stp, k));
  // the liquid fund's gain: each round has waited about one more month; taxed at the slab rate when redeemed
  const gain = R.reduce((a, r, k) => a + each * (Math.pow(1 + stp.ret / 100, (k + 1) / 12) - 1), 0);
  const done = state.done || {};
  const buys = (amt) => equal ? `buy <b>${r1(amt * F[0].share)}</b> in each fund` : `buy the ${F.length} funds (${F.map((f, i) => r1(amt * f.share)).join(', ')})`;
  const row = (id, when, what) => `<label class="ns-do"><input type="checkbox" data-done="${id}" ${done[id] ? 'checked' : ''}><span class="ns-when">${when}</span><span class="ns-what">${what}</span></label>`;
  const rows = [row('stp-buy', 'Now', `Buy <b>${money(v.lump, true)}</b> of ${esc(stp.fund)}`),
    ...R.map((r, k) => row('stp-round-' + (k + 1), `${day(r.redeem)} → ${day(r.buy)}`, `Redeem <b>${r1(each)}</b>, then ${buys(each)}`)),
    ...(v.monthly > 0 ? [row('sip-start', 'From ' + MON[R[0].buy.getUTCMonth()] + ' ' + R[0].buy.getUTCFullYear(), `Start a monthly SIP of <b>${money(v.monthly, true)}</b>: ${equal ? `<b>${r1(v.monthly * F[0].share)}</b> in each fund` : 'split as in Suggested funds'}`)] : [])].join('');
  return `<div class="ns">${head('', 'Next steps', '', '')}
  <section class="panel ns-card">
   ${flow(v, stp, F, each, R)}
   <div class="ns-foot"><p><b>Not an STP:</b> the funds are with other fund houses, so each month is a redemption, then a purchase.</p>${field('monthly', v.monthly, 'Monthly SIP (₹)', 'sip', '+ Add a SIP')}</div>
  </section>
  <section class="panel ns-card"><h3 class="m3-h">To do</h3>
   <div class="ns-list">${rows}</div>
   <p class="ns-small">Tax: about <b>${r1(gain)}</b> of liquid-fund gain, taxed at your slab rate. Dates move to the next working day around holidays.</p>
  </section>
  <details class="x ns-edit"><summary>Change the amounts</summary><div class="xbody ns-form">
    <label><span>Lump sum (₹)</span><input data-inv="lump" inputmode="decimal" value="${esc(fmtIn(v.lump))}"></label>
    <label><span>Months</span><input data-inv="stp|steps" inputmode="numeric" value="${stp.steps}"></label>
    <label><span>First month</span><input data-inv="stp|start" type="month" value="${stp.start}"></label>
    <label><span>Day of the month</span><input data-inv="stp|day" inputmode="numeric" value="${stp.day || 5}"></label>
    <label><span>Liquid fund</span><input data-inv="stp|fund" value="${esc(stp.fund)}"></label>
    <label><span>Liquid fund return (%)</span><input data-inv="stp|ret" inputmode="decimal" value="${esc(fmtIn(stp.ret))}"></label>
  </div></details>
  <p class="note" style="margin-top:16px">For education. Past returns don’t guarantee future results; we go through the plan together before you act.</p>
  </div>`;
}

/* kept for render.js, which calls it after every render; there is no thread to draw any more */
export function drawThread() {}

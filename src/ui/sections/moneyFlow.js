/* Cashflow → Money flow tab: a flow chart of where each rupee goes this month, how the Yearly spends account is
   divided between the three liquid funds and what stays in it, and the order things happen in.
   Colours follow the accounts everywhere on the page: Salary purple, 1 Basic spends green, 2 Yearly spends blue,
   monthly investing orange (src/styles/29-money-flow.css). */

import { moneyFlow } from '@/engine/flow';
import { LIQUID } from '@/plan/lists';
import { note } from '@/ui/parts/basics';
import { lrows, nmc, sIn, vc } from '@/ui/parts/rows';
import { month, state } from '@/ui/state/store';
import { esc } from '@/ui/utils/dom';
import { money, monthName } from '@/ui/utils/format';

const KEEP = 'Yearly spends account', fundLabel = f => f + ' liquid fund';
export const FUND_SHADES = ['#00788f', '#00b2d2', '#86dcea'];

const amt = (n, cls = '') => `<b class="mf-amt ${cls}">${money(n, true)}</b>`;
const kid = (label, value, extra = '', cls = '') => `<li><div class="mf-kid ${cls}"><span class="mf-kname">${label}</span>${value}</div>${extra}</li>`;
const drop = label => `<i class="mf-drop" aria-hidden="true"><span>${label}</span></i>`;

export function flowChart(e) {
  const f = moneyFlow(e), t = f.t, w = e.salary + e.spouse + e.freelance + e.other;
  const funds = f.funds.map((x, i) => `<li><div class="mf-kid mf-fund" style="--fc:${FUND_SHADES[i]}"><div class="mf-fhead"><span class="mf-kname">${esc(fundLabel(x.name))}</span>${amt(x.monthly)}</div>
   <div class="mf-fpots">${x.pots.length ? x.pots.map(b => `<span>${esc(b.name)}</span>`).join('') : '<em>No pot kept here yet</em>'}</div>
   <div class="mf-swap"><span>↓ SIP from account 2</span><span>↑ Redeem to account 2</span></div></div></li>`).join('');
  const kept = `<li><div class="mf-kid mf-stay"><div class="mf-fhead"><span class="mf-kname">Stays in account 2</span>${amt(f.kept.monthly)}</div><div class="mf-fpots">${f.kept.pots.map(b => `<span>${esc(b.name)}</span>`).join('') || '<em>Nothing</em>'}</div></div></li>`;
  const col = (cls, num, title, sub, value, edge, kids) => `<div class="mf-col ${cls}">${drop(edge)}<div class="mf-node"><h4><span class="number">${num}</span>${title}</h4>${amt(value, 'big')}<p>${sub}</p></div><ul class="mf-kids">${kids}</ul></div>`;
  return `<div class="mflow" role="figure" aria-label="Where the money goes each month">
  <div class="mf-legend"><span class="k-salary">Salary account</span><span class="k-basic">1 Basic spends</span><span class="k-yearly">2 Yearly spends &amp; its liquid funds</span><span class="k-invest">Monthly investing</span></div>
  <div class="mf-top"><div class="mf-node mf-income"><h4>Income</h4>${amt(w, 'big')}<div class="mf-src">${[['Main income', e.salary], ['Spouse', e.spouse], ['Freelance', e.freelance], ['Other', e.other]].filter(x => x[1] > 0).map(x => `<span>${x[0]} <b>${money(x[1], true)}</b></span>`).join('')}</div>${e.tds > 0 ? `<p>${money(e.tds, true)} tax taken at source before it lands</p>` : ''}</div>
   <i class="mf-stem" aria-hidden="true"></i>
   <div class="mf-node mf-salary"><h4><span class="number">₹</span>Salary account</h4>${amt(t.bank, 'big')}<p>Everything lands here first</p></div><i class="mf-stem" aria-hidden="true"></i></div>
  <div class="mf-cols">
   ${col('c-basic', '1', 'Basic spends account', 'Everyday spending through the month', t.toBasic, 'Transfer', f.basic.map(x => kid(x.name, amt(x.monthly))).join(''))}
   ${col('c-yearly', '2', 'Yearly spends account', 'The pots, for bills that come a few times a year', t.toYearly, 'Transfer', funds + kept)}
   ${col('c-invest', '↗', 'Monthly investing', 'Paid straight from Salary by SIP', t.investit, 'SIP', f.invest.map(x => kid(esc(x.name), amt(x.monthly, x.spare ? (x.monthly < 0 ? 'neg' : 'spare') : ''))).join(''))}
   ${col('c-stay', '₹', 'Stays in Salary', 'Kept back for tax, work and the unexpected', t.tax + e.work + t.buffer, 'Stays', kid('Tax reserve', amt(t.tax)) + kid('Work costs', amt(e.work)) + (e.contingency ? kid('Contingency', amt(e.contingency)) : '') + kid('Working buffer', amt(t.buffer - (e.contingency || 0), t.buffer - (e.contingency || 0) < -1 ? 'neg' : 'pos')))}
  </div></div>`;
}

export function yearlySplit(e) {
  const f = moneyFlow(e), total = f.t.toYearly || 1, s = state;
  const parts = [...f.funds.map((x, i) => ({ name: fundLabel(x.name), v: x.monthly, c: FUND_SHADES[i] })), { name: 'Stays in account 2', v: f.kept.monthly, c: '#d9d2e0' }];
  const bar = `<div class="mf-bar" role="img" aria-label="${parts.map(p => p.name + ' ' + Math.round(p.v / total * 100) + '%').join(', ')}">${parts.filter(p => p.v > 0).map(p => `<span style="flex:${p.v};background:${p.c}"></span>`).join('')}</div>
   <div class="mf-barkey">${parts.map(p => `<div><i style="background:${p.c}"></i><span>${esc(p.name)}</span><b>${money(p.v, true)}</b><small>${Math.round(p.v / total * 100)}% · ${money(p.v * 12, true)} a year</small></div>`).join('')}</div>`;
  const opts = [KEEP, ...LIQUID.map(fundLabel)];
  const rows = s.budget.map((b, i) => ({ b, i })).filter(x => x.b.annual).map(({ b, i }) => {
    const v = e.budget[i].amount, where = b.fund ? fundLabel(b.fund) : KEEP;
    return [nmc(b.name), vc(money(v, true), 'm'), vc(money(v * 12, true), 'm'), sIn(`data-fund="${i}"`, opts, where, 'Where ' + b.name + ' is kept')];
  });
  return bar + `<div class="mf-split">${lrows('minmax(0,1fr) 96px 110px 270px', ['Pot', '>Per month', '>A year', 'Kept in'], rows, 'one')}</div>` +
    note('Choose where each pot’s money waits. A pot in a liquid fund goes in by SIP from account 2, and is redeemed back into account 2 when its bill is due. A pot kept in account 2 simply stays there. Amounts are for ' + monthName(month) + '.');
}

export function monthSteps(e) {
  const f = moneyFlow(e), t = f.t, done = (i, label) => `<label class="tick"><input type="checkbox" data-done="${month + '-three-accounts-v3-' + i}" ${state.done[month + '-three-accounts-v3-' + i] ? 'checked' : ''}> ${label}</label>`;
  const step = (n, cls, title, body, tick = '') => `<li class="${cls}"><span class="mf-n">${n}</span><div><strong>${title}</strong><p>${body}</p>${tick}</div></li>`;
  return `<ol class="mf-steps">
   ${step(1, 'c-salary', 'Income lands in Salary', `<b class="t-salary">${money(t.bank, true)}</b> is credited to the Salary account.`, done(0, 'Income checked'))}
   ${step(2, 'c-basic', 'Two transfers go out', `<b class="t-basic">${money(t.toBasic, true)}</b> to account 1 (Basic spends) and <b class="t-yearly">${money(t.toYearly, true)}</b> to account 2 (Yearly spends).`, done(1, 'Account 1 done') + ' ' + done(2, 'Account 2 done'))}
   ${step(3, 'c-invest', 'Monthly investing goes out of Salary', `<b class="t-invest">${money(t.investit, true)}</b> by SIP, straight from the Salary account. No transfer needed.`, done(3, 'Investing paid'))}
   ${step(4, 'c-yearly', 'Three liquid-fund SIPs debit account 2', f.funds.map(x => `<b class="t-yearly">${money(x.monthly, true)}</b> to ${esc(fundLabel(x.name))}`).join(', ') + `. The other <b class="t-yearly">${money(f.kept.monthly, true)}</b> stays in account 2.`, done(4, 'Liquid-fund SIPs went through'))}
   ${step(5, 'c-yearly', 'When a bill is due', 'Redeem what is needed from that pot’s liquid fund back into account 2. It usually arrives the next working day. Then pay the bill from account 2.')}
  </ol>`;
}

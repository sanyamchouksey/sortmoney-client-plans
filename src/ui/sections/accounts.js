/* Cashflow → "This month's transfers": the accounts, what moves between them each month, and the tick boxes.
   The routine: income lands in the Salary account, and monthly investing is paid straight from Salary.
   Two transfers go out each month: the monthly spending to account 1 (Basic spends) and the pots to
   account 2 (Yearly spends). Tax, work costs and the working buffer stay in Salary. */

import { sum } from '@/engine/helpers';
import { moneyFlow } from '@/engine/flow';
import { yearlyPots } from '@/engine/pots';
import { effective } from '@/engine/totals';
import { btn, note } from '@/ui/parts/basics';
import { ownerOf } from '@/ui/sections/moneyFlow';
import { month, state } from '@/ui/state/store';
import { esc } from '@/ui/utils/dom';
import { money, monthName } from '@/ui/utils/format';

export function accountSystem(t){
 const e=effective(state,month),mon=e.budget.filter(b=>!b.annual&&b.account!=='Salary account'),mf=moneyFlow(e),due=yearlyPots(state,month).filter(x=>x.due&&x.months>0).sort((a,b)=>a.due.localeCompare(b.due))[0];
 const done=(i,label)=>`<label class="tick"><input type="checkbox" data-done="${month+'-three-accounts-v3-'+i}" ${state.done[month+'-three-accounts-v3-'+i]?'checked':''}> ${label}</label>`;
 const who=k=>ownerOf(k)?`<p class="mf-owner">${esc(ownerOf(k))}</p>`:'',copy=n=>`<button class="btn light sm" data-copy="${Math.round(n)}">Copy transfer amount</button>`,row=(l,v,strong=false)=>`<div class="row"><span>${l}</span>${strong?`<strong>${v}</strong>`:`<span>${v}</span>`}</div>`;
 return`<div class="grid three account-system"><section class="panel account"><h3><span class="number">₹</span>Salary account</h3>${who('salary')}<p class="eyebrow account-role">Expected income credited</p><div class="money">${money(t.bank)}</div>${note('All income lands here, and monthly investing is paid straight from here. At the start of the month, two transfers go out: basic spends to account 1 and yearly spends to account 2.')}<div class="account-detail">${row('Stays here after both transfers',money(t.stays),true)}${row('Monthly investing · paid from here',money(t.investit))}${t.own>0?row('Own monthly spends · paid from here',money(t.own)):''}${row('Tax reserve',money(t.tax))}${row('Work costs',money(e.work))}${e.contingency?row('Contingency',money(e.contingency)):''}${row('Working buffer',money(t.buffer-(e.contingency||0)))}</div><footer>${done(0,'Income checked')}${done(3,'Investing paid')}</footer></section>
 <section class="panel account"><h3><span class="number">1</span>Basic spends account</h3>${who('basic')}<p class="eyebrow account-role">Transfer from Salary each month</p><div class="money">${money(t.toBasic)}</div>${note('For everyday household spending through the month: the monthly spending list'+(t.own>0?', apart from the own spends that stay in Salary':'')+'.')}<div class="account-detail">${['Essential','Required','Additional'].map(k=>row(k,money(sum(mon.filter(b=>b.priority===k),b=>b.amount)))).join('')}</div><footer>${copy(t.toBasic)}${done(1,'Transferred')}</footer></section>
 <section class="panel account"><h3><span class="number">2</span>Yearly spends account</h3>${who('yearly')}<p class="eyebrow account-role">Transfer from Salary each month</p><div class="money">${money(t.toYearly)}</div>${note('For the pots: holidays, insurance renewals and other bills that come a few times a year. Three liquid funds are paid by SIP from here and redeemed back here when a bill is due; the rest stays in this account.')}<div class="account-detail">${row('Across the year',money(t.toYearly*12),true)}${mf.funds.map(f=>row('SIP to '+esc(f.scheme||f.name+' liquid fund'),money(f.monthly))).join('')}${row('Stays in this account',money(mf.kept.monthly))}${due?row('Next due',esc(due.name)+' · '+monthName(due.due)):''}</div><footer>${copy(t.toYearly)}${done(2,'Transferred')}</footer></section></div>`+
 `<section class="panel invest-box"><div><p class="eyebrow">Paid straight from Salary · no transfer needed</p><h2>Monthly investing</h2><p class="sub">SIPs and other monthly investments go out directly from the Salary account, so this money never sits in a spending account. Goals & investing gives every rupee of it a job.</p></div><div class="invest-amount"><div class="money">${money(t.investit)} <span class="note">/ month</span></div><span class="pill">Part of the ${money(t.stays)} that stays in Salary</span></div><div class="invest-breakdown"><span>${money(t.toBasic)} to Basic spends + ${money(t.toYearly)} to Yearly spends move out; ${money(t.investit)} of investing is paid from Salary.</span>${btn('Open goals & investing','alloc',true,true)}</div></section>`+
 note('Salary '+money(t.bank)+' = Basic spends '+money(t.toBasic)+' + Yearly spends '+money(t.toYearly)+' + '+money(t.stays)+' staying in Salary, which pays monthly investing ('+money(t.investit)+'), the tax reserve and work costs. The tick boxes are your own record — they don’t move money.');
}

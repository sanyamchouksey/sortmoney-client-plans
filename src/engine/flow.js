/* Cashflow → Money flow: where each rupee of the month goes, account by account.
   Salary → account 1 (Basic spends), account 2 (Yearly spends), monthly investing (paid from Salary) and what stays.
   Account 2 → the three liquid funds (an auto-debit SIP each, redeemed back into account 2 when a bill is due)
   and the pots that stay in account 2 itself. Works on the plan for one month: pass effective(state, month). */

import { retMonthly, unallocated } from '@/engine/goals';
import { sum } from '@/engine/helpers';
import { totals } from '@/engine/totals';
import { LIQUID } from '@/plan/lists';

export function moneyFlow(s){
  const t=totals(s),pots=s.budget.filter(b=>b.annual),mon=s.budget.filter(b=>!b.annual&&b.account!=='Salary account'),own=s.budget.filter(b=>!b.annual&&b.account==='Salary account');
  const funds=LIQUID.map(name=>{const p=pots.filter(b=>b.fund===name);return{name,scheme:s.liquidNames?.[name]||'',pots:p,monthly:sum(p,b=>b.amount)}});
  const kept=pots.filter(b=>!LIQUID.includes(b.fund));
  return{t,own,
    basic:['Essential','Required','Additional'].map(k=>({name:k,monthly:sum(mon.filter(b=>b.priority===k),b=>b.amount)})),
    funds,kept:{pots:kept,monthly:sum(kept,b=>b.amount)},toFunds:sum(funds,f=>f.monthly),
    invest:[{name:'Retirement',monthly:retMonthly(s),funds:(s.retFunds||[]).filter(f=>f.monthly>0)},...s.goals.filter(g=>g.monthly>0).map(g=>({name:g.name,monthly:g.monthly,funds:(g.funds||[]).filter(f=>f.monthly>0)})),{name:unallocated(s)<0?'Beyond monthly investing':'Not given a job yet',monthly:unallocated(s),spare:true}].filter(x=>Math.abs(x.monthly)>=1||!x.spare)};
}

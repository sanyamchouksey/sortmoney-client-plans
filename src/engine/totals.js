/* Income, tax, spending and the monthly account routine; and the plan grown to a later planning month. */

import { clone, stepOf, sum } from '@/engine/helpers';

/* The monthly routine: income lands in the Salary account and monthly investing (investit) is paid straight from it.
   Monthly rows marked "Salary account" (one person's own spends) are paid from Salary and are not transferred.
   Two transfers go out: the rest of the monthly spending to the Basic spends account (toBasic) and the pots to the Yearly spends
   account (toYearly). stays = what is left in Salary after them: investing, the tax reserve, work costs and the buffer. */
export function totals(s){let gross=s.salary+s.spouse+s.freelance+s.other,tax=Math.max(0,s.tax/12-s.tds),bank=gross-s.tds,spending=sum(s.budget,x=>x.amount),monthly=sum(s.budget.filter(x=>!x.annual),x=>x.amount),yearly=spending-monthly,own=sum(s.budget.filter(x=>!x.annual&&x.account==='Salary account'),x=>x.amount),toBasic=monthly-own,toYearly=yearly,investit=s.invest,stays=bank-spending,buffer=stays-investit-tax-s.work;return{gross,tax,bank,available:bank-tax,spending,monthly,yearly,own,toBasic,toYearly,investit,stays,buffer,essential:sum(s.budget.filter(x=>x.priority==='Essential'),x=>x.amount),required:sum(s.budget.filter(x=>x.priority!=='Additional'),x=>x.amount)}}
/* The plan as it will be in a later planning month: spending, income, investing and work costs grown by whole years. */
export function effective(plan,month){let s=clone(plan),n=Math.max(0,Math.floor(((+month.slice(0,4)-2026)*12+(+month.slice(5)-11))/12));if(n){s.budget=s.budget.map(x=>({...x,amount:x.amount*(1+s.inflation/100)**n}));for(let k of ['salary','spouse','freelance','other'])s[k]*=(1+s.incomeGrowth/100)**n;s.invest*=Math.pow(1+stepOf(s)/100,n);s.work*=Math.pow(1+s.inflation/100,n)}return monthOf(s,month)}
/* A month with its own figures (s.months["2026-12"]): a different income for that month (the salary and freelance
   lines scaled to the new total), a different monthly investing total, and different SIPs for named goals. Every other
   month follows the plan as usual. */
export const specialMonth=(s,month)=>s.months&&s.months[month]||null;
function monthOf(s,month){const m=specialMonth(s,month);if(!m)return s;const keys=['salary','spouse','freelance','other'],was=sum(keys,k=>s[k]||0);
 if(Number.isFinite(m.income)&&was>0){const f=m.income/was;for(let k of keys)s[k]=(s[k]||0)*f}
 if(Number.isFinite(m.invest))s.invest=m.invest;if(Number.isFinite(m.retInvest))s.retInvest=m.retInvest;
 if(m.goals&&typeof m.goals==='object')s.goals=s.goals.map(g=>{const v=m.goals[g.name];if(!Number.isFinite(v))return g;const was=g.monthly||0,f=was>0?v/was:0;return{...g,monthly:v,funds:(g.funds||[]).map(x=>({...x,monthly:was>0?(x.monthly||0)*f:x.monthly}))}});
 return s}

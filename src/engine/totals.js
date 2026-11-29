/* Income, tax, spending and the monthly account routine; and the plan grown to a later planning month. */

import { clone, stepOf, sum } from '@/engine/helpers';

/* The monthly routine: income lands in the Salary account and monthly investing (investit) is paid straight from it.
   Monthly rows marked "Salary account" (one person's own spends) are paid from Salary and are not transferred.
   Two transfers go out: the rest of the monthly spending to the Basic spends account (toBasic) and the pots to the Yearly spends
   account (toYearly). stays = what is left in Salary after them: investing, the tax reserve, work costs and the buffer. */
export function totals(s){let gross=s.salary+s.spouse+s.freelance+s.other,tax=Math.max(0,s.tax/12-s.tds),bank=gross-s.tds,spending=sum(s.budget,x=>x.amount),monthly=sum(s.budget.filter(x=>!x.annual),x=>x.amount),yearly=spending-monthly,own=sum(s.budget.filter(x=>!x.annual&&x.account==='Salary account'),x=>x.amount),toBasic=monthly-own,toYearly=yearly,investit=s.invest,stays=bank-spending,buffer=stays-investit-tax-s.work;return{gross,tax,bank,available:bank-tax,spending,monthly,yearly,own,toBasic,toYearly,investit,stays,buffer,essential:sum(s.budget.filter(x=>x.priority==='Essential'),x=>x.amount),required:sum(s.budget.filter(x=>x.priority!=='Additional'),x=>x.amount)}}
/* The plan as it will be in a later planning month: spending, income, investing and work costs grown by whole years. */
export function effective(plan,month){let s=clone(plan),n=Math.max(0,Math.floor(((+month.slice(0,4)-2026)*12+(+month.slice(5)-11))/12));if(n){s.budget=s.budget.map(x=>({...x,amount:x.amount*(1+s.inflation/100)**n}));for(let k of ['salary','spouse','freelance','other'])s[k]*=(1+s.incomeGrowth/100)**n;s.invest*=Math.pow(1+stepOf(s)/100,n);s.work*=Math.pow(1+s.inflation/100,n)}return s}

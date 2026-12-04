/* Small shared helpers for the calculations: adding up, copying a plan, age, and the status words for "have vs need". */

import { P } from '@/engine/parameters';

export function currentAge(s){let d=new Date(s.dob+"T12:00:00Z"),a=2026-d.getUTCFullYear();if(d.getUTCMonth()>9||(d.getUTCMonth()===9&&d.getUTCDate()>28))a--;return a}
export const sum=(a,f=x=>x)=>a.reduce((s,x)=>s+f(x),0);
/* The yearly raise in monthly investing counts only when it is switched on (off unless chosen). */
export const stepOf=s=>s.stepOn?(s.step||0):0;
/* The expected return of a set of funds (each fund's "ret", typed in on Suggested funds), weighted by its monthly SIP
   (or by what is kept in it when nothing goes in monthly). A fund with no return typed in counts at the fallback.
   With no returns typed in at all, the fallback is used: the plan's assumption as before. */
export function fundsRet(funds,fallback,which){const a=(funds||[]).filter(f=>f&&f.name);if(!a.some(f=>Number.isFinite(f.ret)||Number.isFinite(f[which])))return fallback;const w=f=>f.monthly||f.value||0,W=a.reduce((x,f)=>x+w(f),0),r=f=>retCase(f,which,fallback);return W?a.reduce((x,f)=>x+w(f)*r(f),0)/W:a.reduce((x,f)=>x+r(f),0)/a.length}
/* One fund's return in a case: 'lo' or 'hi' (the low and high end of its range), else its realistic return.
   A range end not typed in falls back to the realistic return, and that to the plan's assumption. */
export const retCase=(f,which,fallback)=>which&&Number.isFinite(f[which])?f[which]:Number.isFinite(f.ret)?f.ret:fallback;
/* The return while working, for retirement: from the retirement funds when their returns are typed in, else s.pre.
   s.retCase ('lo' or 'hi') asks for the low or high end of the funds' ranges. */
export const preOf=s=>fundsRet(s.retFunds,s.pre,s.retCase);
/* Whether any fund has a return range typed in, so a band can be shown. */
export const hasRange=f=>(f||[]).some(x=>x&&x.name&&(Number.isFinite(x.lo)||Number.isFinite(x.hi)));
export const fromFunds=f=>(f||[]).some(x=>x&&x.name&&Number.isFinite(x.ret));
export const clone=x=>JSON.parse(JSON.stringify(x));
export function statusOf(have,need){return have===null||have===undefined||need===null||need===undefined?['To confirm','']:have>=need?['In place','good']:have>=need*P.BUILDING?['Building','warn']:['Let’s build this','bad']}

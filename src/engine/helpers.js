/* Small shared helpers for the calculations: adding up, copying a plan, age, and the status words for "have vs need". */

import { P } from '@/engine/parameters';

export function currentAge(s){let d=new Date(s.dob+"T12:00:00Z"),a=2026-d.getUTCFullYear();if(d.getUTCMonth()>9||(d.getUTCMonth()===9&&d.getUTCDate()>28))a--;return a}
export const sum=(a,f=x=>x)=>a.reduce((s,x)=>s+f(x),0);
/* The yearly raise in monthly investing counts only when it is switched on (off unless chosen). */
export const stepOf=s=>s.stepOn?(s.step||0):0;
export const clone=x=>JSON.parse(JSON.stringify(x));
export function statusOf(have,need){return have===null||have===undefined||need===null||need===undefined?['To confirm','']:have>=need?['In place','good']:have>=need*P.BUILDING?['Building','warn']:['Let’s build this','bad']}

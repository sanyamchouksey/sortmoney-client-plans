/* Goals and retirement money: each goal's own bucket, asset-mix returns, and the monthly investing retirement needs. */

import { fundsRet, stepOf, sum } from '@/engine/helpers';
import { goalLoan, loanOf } from '@/engine/loans';
import { P } from '@/engine/parameters';
import { projection } from '@/engine/projection';
import { totals } from '@/engine/totals';
import { MIXKEYS } from '@/plan/lists';

/* Monthly investing: what income allows (canInvest: after tax, spending, work costs and the contingency kept back),
   what is invested (s.invest), what goes to retirement (entered, s.retInvest) and to each goal (g.monthly);
   unallocated = what is left for other goals. */
export function retMonthly(s){return s.retInvest??s.invest-sum(s.goals,g=>g.monthly)}
export function unallocated(s){return s.invest-retMonthly(s)-sum(s.goals,g=>g.monthly)}
export function canInvest(s){const t=totals(s);return t.available-t.spending-s.work-(s.contingency||0)}
export function defMix(years){return{...(P.MIX.find(b=>years<=b.years)||P.MIX.at(-1)).mix}}
export function mixTotal(m){return MIXKEYS.reduce((a,[k])=>a+m[k],0)}
export function mixReturn(m){let t=mixTotal(m);return t?MIXKEYS.reduce((a,[k])=>a+m[k]*P.RET[k],0)/t:0}
/* A goal's return: from its funds' expected returns when typed in, else its asset mix. */
export const goalRate=(g,which)=>fundsRet(g.funds,mixReturn(g.mix),which);
export function goalPlan(g,s){let n=Math.max(0,g.year-2026),L=goalLoan(g,s),then=L.then,target=L.target,r=goalRate(g,s.retCase)/100,rm=(1+r)**(1/12)-1,A=rm?((1+rm)**12-1)/rm:12,F=0;for(let k=1;k<=n;k++)F+=(1+stepOf(s)/100)**(k-1)*A*(1+r)**(n-k);let base=g.alloc*(1+r)**n,value=base+g.monthly*F,gap=target-value,ok=gap<=1,share=target?value/target*100:0;return{n,then,target,loan:L,rate:r*100,value,gap,ok,share,need:F?Math.ceil(Math.max(0,target-base)/F/100)*100:null,suggest:g.suggest??null,hold:!!g.hold,status:g.hold?['On hold','']:ok?['On track','good']:share>=P.NEARLY?['Nearly there','warn']:['Needs more','bad']}}
/* What a goal is asked to get each month: the advisor's suggested amount if one is set, else the working estimate. */
export const wantOf=p=>p.suggest??p.need;
/* Goals that count towards "on track": a goal on hold (paused by the advisor, nothing invested for now) is left out. */
export const activeGoals=s=>s.goals.filter(g=>!g.hold);
export function goalSeries(g,s){let n=Math.max(1,g.year-2026),r=goalRate(g,s.retCase)/100,rm=(1+r)**(1/12)-1,A=rm?((1+rm)**12-1)/rm:12,inf=(g.inflation??s.inflation)/100,part=loanOf(g).on?loanOf(g).down/100:1,F=0,out=[];for(let k=0;k<=n;k++){if(k>0)F=F*(1+r)+(1+stepOf(s)/100)**(k-1)*A;out.push({year:2026+k,value:g.alloc*(1+r)**k+g.monthly*F,cost:g.amount*(1+inf)**k*part})}return out}
export function retNeed(s,p){if(!(p.target>0))return 0;const t=totals(s),gm=sum(s.goals,g=>g.monthly),hit=v=>projection({...s,retInvest:v}).atRetirement>=p.target,hi=Math.max(0,t.gross-t.tax-s.work-t.spending-gm);if(!hit(hi))return null;let lo=0,up=hi;for(let i=0;i<40;i++){let m=(lo+up)/2;hit(m)?up=m:lo=m}return Math.ceil(up/500)*500}

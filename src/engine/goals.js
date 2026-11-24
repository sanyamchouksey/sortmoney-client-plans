/* Goals and retirement money: each goal's own bucket, asset-mix returns, and the monthly investing retirement needs. */

import { sum } from '@/engine/helpers';
import { P } from '@/engine/parameters';
import { projection } from '@/engine/projection';
import { totals } from '@/engine/totals';
import { MIXKEYS } from '@/plan/lists';

export function retMonthly(s){return s.invest-sum(s.goals,g=>g.monthly)}
export function defMix(years){return{...(P.MIX.find(b=>years<=b.years)||P.MIX.at(-1)).mix}}
export function mixTotal(m){return MIXKEYS.reduce((a,[k])=>a+m[k],0)}
export function mixReturn(m){let t=mixTotal(m);return t?MIXKEYS.reduce((a,[k])=>a+m[k]*P.RET[k],0)/t:0}
export function goalPlan(g,s){let n=Math.max(0,g.year-2026),then=g.amount*(1+(g.inflation??s.inflation)/100)**n,r=mixReturn(g.mix)/100,rm=(1+r)**(1/12)-1,A=rm?((1+rm)**12-1)/rm:12,F=0;for(let k=1;k<=n;k++)F+=(1+s.step/100)**(k-1)*A*(1+r)**(n-k);let base=g.alloc*(1+r)**n,value=base+g.monthly*F,gap=then-value,ok=gap<=1,share=then?value/then*100:0;return{n,then,rate:r*100,value,gap,ok,share,need:F?Math.ceil(Math.max(0,then-base)/F/100)*100:null,status:ok?['On track','good']:share>=P.NEARLY?['Nearly there','warn']:['Needs more','bad']}}
export function goalSeries(g,s){let n=Math.max(1,g.year-2026),r=mixReturn(g.mix)/100,rm=(1+r)**(1/12)-1,A=rm?((1+rm)**12-1)/rm:12,inf=(g.inflation??s.inflation)/100,F=0,out=[];for(let k=0;k<=n;k++){if(k>0)F=F*(1+r)+(1+s.step/100)**(k-1)*A;out.push({year:2026+k,value:g.alloc*(1+r)**k+g.monthly*F,cost:g.amount*(1+inf)**k})}return out}
export function retNeed(s,p){if(!(p.target>0))return 0;const t=totals(s),gm=sum(s.goals,g=>g.monthly),hit=v=>projection({...s,invest:v+gm}).atRetirement>=p.target,hi=Math.max(0,t.gross-t.tax-s.work-t.spending-gm);if(!hit(hi))return null;let lo=0,up=hi;for(let i=0;i<40;i++){let m=(lo+up)/2;hit(m)?up=m:lo=m}return Math.ceil(up/500)*500}

/* Screen 5: Projections, every goal carried forward, with what-if sliders. */

import { hasRange } from '@/engine/helpers';
import { projection } from '@/engine/projection';
import { head } from '@/ui/layout/pageHeader';
import { btn, pill } from '@/ui/parts/basics';
import { fold } from '@/ui/parts/folds';
import { goalSimFold } from '@/ui/sections/goalSim';
import { goalsTable } from '@/ui/sections/goalsTable';
import { retireBody } from '@/ui/sections/retirement';
import { folds, state } from '@/ui/state/store';
import { money } from '@/ui/utils/format';

import { attentionCount, glance, tile } from '@/ui/sections/highlights';
import { goalPlan } from '@/engine/goals';
export function future(){const s=state,pr=projection(s),ok=pr.atRetirement>=pr.target;s.goals.forEach((g,i)=>{if(folds['pj'+i]===undefined)folds['pj'+i]=true});
 return head('','Projections','Every goal carried forward to the year it is needed. Move the sliders to try a what-if; nothing in your plan changes until you keep it.',`<span class="inlineactions" style="margin:0">${btn('More assumptions','assumptions')}${btn('Add a goal','item:goal',false)}</span>`)+
 fold('gl-proj','At a glance','where retirement and each goal are heading',(()=>{const n=attentionCount('proj');return n?`<span class="negative">${n} need${n>1?'':'s'} attention</span>`:'<span class="positive">All in order</span>'})(),glance('proj',[tile(ok?'s-good':'s-bad','At retirement, age '+s.retire,money(pr.atRetirement),'of '+money(pr.target)+' needed'+(hasRange(s.retFunds)?'; range '+money(projection({...s,retCase:'lo'}).atRetirement)+' to '+money(projection({...s,retCase:'hi'}).atRetirement):''),'gret'),tile(pr.firstGap?'s-bad':'s-good','Money lasts',pr.firstGap?'to age '+pr.firstGap.age:'to age '+s.end,pr.firstGap?'runs short in '+pr.firstGap.year:'the whole plan','future'),(()=>{const A=s.goals.filter(g=>!g.hold),on=A.filter(g=>goalPlan(g,s).ok).length,held=s.goals.length-A.length;return tile(!A.length?'s-none':on===A.length?'s-good':on*2>=A.length?'s-warn':'s-bad','Goals on track',A.length?on+' of '+A.length:'None yet',held?held+' on hold':'besides retirement','goals')})(),tile('c-invest','Investing each month',money(s.invest,true),'rising '+s.step+'% a year','alloc')]))+
 fold('pjall','Every goal, side by side',(s.goals.length+1)+' goal'+(s.goals.length?'s':''),'',goalsTable(s))+
 fold('pjret','Retirement','age '+s.retire+' · '+money(pr.target)+' needed',pill(ok?['On course','good']:['A gap we can close','bad']),retireBody())+
 s.goals.map((g,i)=>goalSimFold(g,i)).join('')+
 `<div class="foldfoot" style="margin-top:12px"><span>${s.goals.length?'Every goal you add gets its own projection here.':'Add a goal, such as a car in 2030, and its projection appears here.'}</span>${btn('Add a goal','item:goal',false,true)}</div>`}

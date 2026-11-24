/* Screen 5: Projections, every goal carried forward, with what-if sliders. */

import { projection } from '@/engine/projection';
import { head } from '@/ui/layout/pageHeader';
import { btn, pill } from '@/ui/parts/basics';
import { fold } from '@/ui/parts/folds';
import { goalSimFold } from '@/ui/sections/goalSim';
import { goalsTable } from '@/ui/sections/goalsTable';
import { retireBody } from '@/ui/sections/retirement';
import { folds, state } from '@/ui/state/store';
import { money } from '@/ui/utils/format';

export function future(){const s=state,pr=projection(s),ok=pr.atRetirement>=pr.target;s.goals.forEach((g,i)=>{if(folds['pj'+i]===undefined)folds['pj'+i]=true});
 return head('','Projections','Every goal carried forward to the year it is needed. Move the sliders to try a what-if; nothing in your plan changes until you keep it.',`<span class="inlineactions" style="margin:0">${btn('More assumptions','assumptions')}${btn('Add a goal','item:goal',false)}</span>`)+
 fold('pjall','Every goal at a glance',(s.goals.length+1)+' goal'+(s.goals.length?'s':''),'',goalsTable(s))+
 fold('pjret','Retirement','age '+s.retire+' · '+money(pr.target)+' needed',pill(ok?['On course','good']:['A gap we can close','bad']),retireBody())+
 s.goals.map((g,i)=>goalSimFold(g,i)).join('')+
 `<div class="foldfoot" style="margin-top:12px"><span>${s.goals.length?'Every goal you add gets its own projection here.':'Add a goal, such as a car in 2030, and its projection appears here.'}</span>${btn('Add a goal','item:goal',false,true)}</div>`}

/* Projections → "Every goal at a glance". */

import { goalPlan, retMonthly } from '@/engine/goals';
import { currentAge } from '@/engine/helpers';
import { P } from '@/engine/parameters';
import { projection } from '@/engine/projection';
import { esc } from '@/ui/utils/dom';
import { money } from '@/ui/utils/format';

export function goalsTable(s){const pr=projection(s),rm=retMonthly(s),rows=[{name:'Retirement',when:'Age '+s.retire+' · '+(2026+s.retire-currentAge(s)),then:pr.target,value:pr.atRetirement,monthly:Math.max(0,rm),need:null,alloc:s.portfolio},...s.goals.map(g=>{let p=goalPlan(g,s);return{name:g.name,when:String(g.year),then:p.then,value:p.value,monthly:g.monthly,need:p.need,alloc:g.alloc}}).sort((a,b)=>a.when.localeCompare(b.when))];
 return`<div class="tablewrap" style="margin-top:8px"><table class="gproj"><thead><tr><th>Goal</th><th>When</th><th class="num">Set aside today</th><th class="num">Monthly</th><th class="num">Cost then</th><th class="num">Grows to</th><th style="width:26%">Funded</th></tr></thead><tbody>${rows.map(r=>{let share=r.then>0?r.value/r.then*100:100,ok=r.value>=r.then-1;return`<tr><td><strong>${esc(r.name)}</strong></td><td>${r.when}</td><td class="num">${money(r.alloc,true)}</td><td class="num">${money(r.monthly,true)}${r.need!==null&&!ok?`<br><span class="note">needs ${money(r.need,true)}</span>`:''}</td><td class="num">${money(r.then)}</td><td class="num">${money(r.value)}</td><td><div class="fundbar"><i style="width:${Math.max(2,Math.min(100,share))}%;background:${ok?'var(--green)':share>=P.NEARLY?'var(--amber)':'var(--pink)'}"></i></div><span class="${ok?'positive':'negative'}">${ok?'Fully funded'+(share>101?' · '+Math.round(share)+'%':''):Math.round(share)+'% · '+money(r.then-r.value)+' short'}</span></td></tr>`}).join('')}</tbody></table></div><p class="note" style="margin:6px 0 0">Each goal grows in its own bucket: savings set aside plus monthly investing, raised ${s.step}% every year, at the return its asset mix points to. Once a goal’s year has passed, its monthly investing moves to retirement.</p>`}

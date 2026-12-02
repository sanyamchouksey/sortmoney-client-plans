/* Projections → one goal's what-if sliders and chart. */

import { stepOf } from '@/engine/helpers';
import { goalPlan, goalRate, wantOf } from '@/engine/goals';
import { fromFunds } from '@/engine/helpers';
import { goalChart } from '@/ui/charts/goal';
import { btn, pill } from '@/ui/parts/basics';
import { fold } from '@/ui/parts/folds';
import { gsim, state } from '@/ui/state/store';
import { esc } from '@/ui/utils/dom';
import { money } from '@/ui/utils/format';

export function goalSimInner(g,i){const s=state,G={...g,...(gsim[i]||{})},p=goalPlan(G,s),changed=!!gsim[i];return`<div class="simstats">${[[(p.loan.on?'Down payment in ':'Cost in ')+G.year,money(p.target),''],['Grows to',money(p.value),''],[p.ok?'Ahead by':'Still to fund',money(Math.abs(p.gap)),p.ok?'positive':'negative'],[p.suggest!==null?'Suggested each month':'Needed each month today',wantOf(p)===null?'Due now':money(wantOf(p)),wantOf(p)!==null&&G.monthly<wantOf(p)?'negative':'positive']].map(([l,v,c])=>`<div><span>${l}</span><b class="${c}">${v}</b></div>`).join('')}</div>${goalChart(G,s)}${p.loan.on?`<p class="note" style="margin:6px 0 0">Loan of ${money(p.loan.amount)} at ${p.loan.rate}% for ${p.loan.years} years: EMI ${money(p.loan.emi)} a month.</p>`:''}${changed?`<div class="scenariobar"><span>Trying a what-if · the goal itself is unchanged</span><span class="inlineactions" style="margin:0">${btn('Reset','gsim-reset|'+i,true,true)}${btn('Keep these numbers','gsim-keep|'+i,false,true)}</span></div>`:''}`}
export function goalSimFold(g,i){const s=state,G={...g,...(gsim[i]||{})},p=goalPlan(G,s),base=goalPlan(g,s),maxM=Math.max(50000,Math.ceil(Math.max(g.monthly*2,Math.max(base.need||0,base.suggest||0)*2)/5000)*5000),maxA=Math.max(500000,Math.ceil(Math.max(g.alloc*2,base.target)/50000)*50000),sl=(f,l,min,max,step,v,isM)=>`<div class="rangefield"><label for="gs-${i}-${f}">${l}<output>${isM?money(v):v}</output></label><input id="gs-${i}-${f}" data-gsim="${i}|${f}" data-m="${isM?1:0}" type="range" min="${min}" max="${max}" step="${step}" value="${v}"></div>`;
 return fold('pj'+i,esc(g.name),G.year+' · '+money(p.target)+(p.loan.on?' down payment':' needed'),pill(p.status),`<div class="simgrid"><div><div class="sliders three">${sl('monthly','Monthly investing',0,maxM,500,G.monthly,1)}${sl('alloc','Savings set aside today',0,maxA,10000,G.alloc,1)}${sl('year','Year you need it',2027,Math.max(2070,g.year+5),1,G.year,0)}</div><p class="note" style="margin:6px 0 0">Cost today ${money(g.amount)}, rising ${g.inflation??s.inflation}% a year. ${stepOf(s)?'Monthly investing rises '+stepOf(s)+'% every year;':'Monthly investing stays the same each year;'} ${fromFunds(g.funds)?'its funds are expected to earn':'the asset mix earns'} about ${goalRate(g).toFixed(1)}% a year.</p></div><div id="gsim-${i}">${goalSimInner(g,i)}</div></div>`)}

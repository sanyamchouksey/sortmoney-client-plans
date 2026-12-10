/* Projections → one goal's what-if sliders and chart. */

import { stepOf } from '@/engine/helpers';
import { goalPlan, goalRate, wantOf } from '@/engine/goals';
import { fromFunds } from '@/engine/helpers';
import { goalChart } from '@/ui/charts/goal';
import { btn, pill } from '@/ui/parts/basics';
import { fold } from '@/ui/parts/folds';
import { gsim, state } from '@/ui/state/store';
import { esc } from '@/ui/utils/dom';
import { fmtIn, money } from '@/ui/utils/format';

export function goalSimInner(g,i){const s=state,G={...g,...(gsim[i]||{})},p=goalPlan(G,s),changed=!!gsim[i];return`<div class="futuremetrics four">${[['Grows to by '+G.year,money(p.value),p.ok?'positive':'negative'],[(p.loan.on?'Down payment in ':'Needed in ')+G.year,money(p.target),''],[p.suggest!==null?'Suggested SIP':'SIP needed today',wantOf(p)===null?'Due now':money(wantOf(p)),wantOf(p)!==null&&G.monthly<wantOf(p)?'negative':'positive'],[p.ok?'Ahead by':'Still to fund',money(Math.abs(p.gap)),p.ok?'positive':'negative']].map(([l,v,c])=>`<div><span class="note">${l}</span><strong class="${c}">${v}</strong></div>`).join('')}</div><section class="panel gchart"><h3>Savings against the cost</h3>${goalChart(G,s)}</section>${p.loan.on?`<p class="note" style="margin:6px 0 0">Loan of ${money(p.loan.amount)} at ${p.loan.rate}% for ${p.loan.years} years: EMI ${money(p.loan.emi)} a month.</p>`:''}${changed?`<div class="scenariobar"><span>Trying a what-if. The goal itself is unchanged.</span><span class="inlineactions" style="margin:0">${btn('Reset','gsim-reset|'+i,true,true)}${btn('Keep these numbers','gsim-keep|'+i,false,true)}</span></div>`:''}`}
export function goalSimFold(g,i){const G={...g,...(gsim[i]||{})},p=goalPlan(G,state),box=(f,l,v,isM)=>`<div class="wbox"><label for="gs-${i}-${f}">${l}</label><span class="wbox-in"><input id="gs-${i}-${f}" data-gsimbox="${i}|${f}" inputmode="decimal" autocomplete="off" value="${isM?fmtIn(v):v}"></span></div>`;
 return fold('pj'+i,esc(g.name),'',pill(p.status),`<section class="panel"><div class="wboxes three">${box('monthly','Monthly SIP',G.monthly,1)}${box('alloc','Savings set aside today',G.alloc,1)}${box('year','Year you need it',G.year,0)}</div></section><div id="gsim-${i}">${goalSimInner(g,i)}</div>`)}

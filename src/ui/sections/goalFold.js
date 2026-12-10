/* Goals & investing → one goal: its numbers, asset mix and funds. */

import { stepOf } from '@/engine/helpers';
import { goalPlan, unallocated, wantOf } from '@/engine/goals';
import { btn, pill } from '@/ui/parts/basics';
import { fold } from '@/ui/parts/folds';
import { kv, mIn, sIn, vc } from '@/ui/parts/rows';
import { fundsList } from '@/ui/sections/funds';
import { glideChart } from '@/ui/sections/goalGlide';
import { mixEditor } from '@/ui/sections/mix';
import { state } from '@/ui/state/store';
import { esc } from '@/ui/utils/dom';
import { money } from '@/ui/utils/format';

/* Every goal, retirement included, opens the same way: four tiles (what is needed, what it grows to, the monthly SIP and
   the status), then its funds. The rest of the figures sit under "All the figures". */
export function goalTiles(tiles){return`<div class="goaltop">${tiles.map(([l,v,c])=>`<div><span>${l}</span><b class="${c||''}">${v}</b></div>`).join('')}</div>`}
function goalTop(g,i,p){const L=p.loan,ul=unallocated(state);
 return goalTiles([[L.on?'Down payment in '+g.year:'Needed in '+g.year,money(p.target)],['Grows to',money(p.value),p.ok?'positive':'negative'],['Monthly SIP',g.hold?'On hold':money(g.monthly)],['Status',pill(p.status)]])+(ul<-1?`<p class="note negative" style="margin:0 0 8px">Monthly investing is over-allocated by ${money(-ul,true)}.</p>`:'')+`<h3 class="sub3">Funds</h3>${fundsList(i,g.monthly,g.alloc)}`}
export function goalFold(g,i){const s=state,p=goalPlan(g,s),L=p.loan;
 return fold('g'+i,esc(g.name),g.year+', '+(L.on?money(p.target)+' down payment, loan for the rest':money(p.then)+' needed'),pill(p.status),goalTop(g,i,p)+fold('gm'+i,'All the figures','','',kv([['Cost in today’s money',mIn(`data-goal="${i}|amount"`,g.amount,g.name+' cost today')],['Cost in '+g.year,vc(money(p.then,true))],['Year you need it',mIn(`data-goal="${i}|year"`,String(g.year),g.name+' year')],['On hold?',sIn(`data-goal="${i}|hold"`,['No','Yes'],g.hold?'Yes':'No',g.name+' on hold')],['Take a loan for part of it?',sIn(`data-goal="${i}|loanOn"`,['No','Yes'],L.on?'Yes':'No',g.name+' loan')],...(L.on?[['Down payment you save for %',mIn(`data-goal="${i}|down"`,L.down,g.name+' down payment %')],['Down payment in '+g.year,vc(money(p.target,true))],['Loan rate % a year',mIn(`data-goal="${i}|rate"`,L.rate,g.name+' loan rate')],['Loan in '+g.year,vc(money(L.amount,true))],['Loan years',mIn(`data-goal="${i}|years"`,L.years,g.name+' loan years')],[`EMI each month<small>${L.from} to ${L.to}</small>`,vc(money(L.emi,true),'negative')]]:[]),[L.on?'Saved by then':'Savings and investing grow to',vc(money(p.value,true))],['Price rise every year %',mIn(`data-goal="${i}|inflation"`,g.inflation,g.name+' price rise','Plan’s '+s.inflation)],[p.ok?'Ahead by':'Still to fund',vc(money(Math.abs(p.gap),true),p.ok?'positive':'negative')],['Savings set aside',mIn(`data-goal="${i}|alloc"`,g.alloc,g.name+' savings set aside')],['Monthly investing',mIn(`data-goal="${i}|monthly"`,g.monthly,g.name+' monthly investing')],['Suggested each month',mIn(`data-goal="${i}|suggest"`,g.suggest,g.name+' suggested monthly investing','Use the estimate')],['Estimate each month',vc(p.need===null?'Due now':money(p.need,true),'m')],['Rises every year by',vc(stepOf(s)?stepOf(s)+'%':'Off','m')]])+monthlyNotes(g,p)+`<div class="goalgrid"><div><h3>Asset mix</h3>${mixEditor(i,g.mix,'Earns about '+p.rate.toFixed(1)+'% a year.')}</div></div>${glideChart(g)}`)+`<div class="foldfoot"><span>${g.note?esc(g.note):''}</span>${btn('Rename or remove','item-edit:goal:'+i,true,true)}</div>`)}

/* Under each goal's figures: how its monthly investing compares with what it is asked to get, and how much of the
   monthly investing is still free (or over-allocated). */
function monthlyNotes(g,p){const s=state,ul=unallocated(s),want=wantOf(p),out=[];
 if(g.hold)return'';
 if(want!==null&&g.monthly+1<want)out.push(`<p class="note negative">${money(want-g.monthly,true)} a month below the ${p.suggest!==null?'suggested':'estimated'} ${money(want,true)}.</p>`);
 if(ul<-1)out.push(`<p class="note negative">Monthly investing is over-allocated by ${money(-ul,true)}.</p>`);
 return out.length?`<div class="goalnotes">${out.join('')}</div>`:''}

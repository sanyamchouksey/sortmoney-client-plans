/* Goals & investing → one goal: its numbers, asset mix and funds. */

import { goalPlan } from '@/engine/goals';
import { btn, pill } from '@/ui/parts/basics';
import { fold } from '@/ui/parts/folds';
import { kv, mIn, vc } from '@/ui/parts/rows';
import { fundsList } from '@/ui/sections/funds';
import { mixEditor } from '@/ui/sections/mix';
import { state } from '@/ui/state/store';
import { esc } from '@/ui/utils/dom';
import { money } from '@/ui/utils/format';

export function goalFold(g,i){const s=state,p=goalPlan(g,s);
 return fold('g'+i,esc(g.name),g.year+' · '+money(p.then)+' needed',pill(p.status),kv([['Cost in today’s money',mIn(`data-goal="${i}|amount"`,g.amount,g.name+' cost today')],['Cost in '+g.year,vc(money(p.then,true))],['Year you need it',mIn(`data-goal="${i}|year"`,String(g.year),g.name+' year')],['Savings and investing grow to',vc(money(p.value,true))],['Price rise every year %',mIn(`data-goal="${i}|inflation"`,g.inflation,g.name+' price rise','Plan’s '+s.inflation)],[p.ok?'Ahead by':'Still to fund',vc(money(Math.abs(p.gap),true),p.ok?'positive':'negative')],['Savings set aside',mIn(`data-goal="${i}|alloc"`,g.alloc,g.name+' savings set aside')],['Monthly investing',mIn(`data-goal="${i}|monthly"`,g.monthly,g.name+' monthly investing')],['Needed each month today',vc(p.need===null?'Due now':money(p.need,true),p.need===null?'':g.monthly>=p.need?'positive':'negative')],['Rises every year by',vc(s.step+'%','m')]])+`<div class="grid two goalgrid"><div><h3>Asset mix</h3>${mixEditor(i,g.mix,'Earns about '+p.rate.toFixed(1)+'% a year at the plan’s assumptions. '+(p.n<=3?'With '+p.n+' year'+(p.n===1?'':'s')+' to go, most of it belongs in debt and cash.':p.n<=7?'Medium term: some equity, moving to debt as the date nears.':'Long term: more equity, moving to debt in the last few years.'))}</div><div><h3>Funds</h3>${fundsList(i,g.monthly,g.alloc)}</div></div><div class="foldfoot"><span>${g.note?esc(g.note):''}</span>${btn('Rename or remove','item-edit:goal:'+i,true,true)}</div>`)}

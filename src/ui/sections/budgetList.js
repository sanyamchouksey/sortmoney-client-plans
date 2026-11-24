/* Cashflow → Monthly spending and Pots: the two spending lists, and their edit mode. */

import { moneyFlow } from '@/engine/flow';
import { sum } from '@/engine/helpers';
import { listFoot, lrows, mIn, nmc, sIn, tIn, vc, xBtn } from '@/ui/parts/rows';
import { editL, state } from '@/ui/state/store';
import { money } from '@/ui/utils/format';

export function budgetList(k){const s=state,mf=moneyFlow(s),ed=editL===k,yearly=k==='yearly',items=s.budget.map((b,i)=>({b,i})).filter(x=>!!x.b.annual===yearly),total=sum(items,x=>x.b.amount);
 const pri=(b,i)=>sIn(`data-li="budget|${i}|priority"`,['Essential','Required','Additional'],b.priority,b.name+' priority'),a=(b,i)=>mIn(`data-li="budget|${i}|amount"`,b.amount,b.name+' planned monthly amount');
 let body;
 if(!ed)body=lrows('minmax(0,1fr) 62px 98px 112px',['Item','>Today','>Plan / month ₹','Priority'],items.map(({b,i})=>[nmc(b.name),vc(money(b.current,true),'m'),a(b,i),pri(b,i)]));
 else if(!yearly)body=lrows('minmax(0,1fr) 98px 112px 30px',['Item','>Plan / month ₹','Priority',''],items.map(({b,i})=>[tIn(`data-li="budget|${i}|name"`,b.name,'Name of '+b.name),a(b,i),pri(b,i),xBtn('monthly',i,b.name)]),'one');
 else body=lrows('minmax(0,1fr) 98px 112px 128px 108px 30px',['Pot','>Plan / month ₹','Priority','Next due','>Balance today ₹',''],items.map(({b,i})=>{let p=s.pots[b.name]||{opening:null,due:''};return[tIn(`data-li="budget|${i}|name"`,b.name,'Name of '+b.name),a(b,i),pri(b,i),tIn(`data-pot="${i}|due"`,p.due,b.name+' next due month','','month'),mIn(`data-pot="${i}|opening"`,p.opening,b.name+' balance today','To confirm'),xBtn('yearly',i,b.name)]}),'one');
 return body+listFoot(k,ed?(yearly?'Rename, add or remove pots. The due month and today’s balance show whether each pot is on pace.':'Rename, add or remove items. Amounts and priorities change as before.'):yearly?money(total*12,true)+' across the year. '+(mf.toFunds>0?money(mf.toFunds,true)+' a month goes by SIP into three liquid funds and the rest stays in the Yearly spends account until each bill arrives (Money flow tab).':'It stays in the Yearly spends account until each bill arrives.'):money(total*12,true)+' a year. Needs change, so the list does too: use Edit list to rename, add or remove items.',items.length)}

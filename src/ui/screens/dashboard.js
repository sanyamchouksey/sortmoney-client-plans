/* Screen: Dashboard, the whole plan on one page. */

import { goalPlan, retMonthly, retNeed, unallocated } from '@/engine/goals';
import { statusOf, sum } from '@/engine/helpers';
import { P } from '@/engine/parameters';
import { yearlyPots } from '@/engine/pots';
import { projection } from '@/engine/projection';
import { protection } from '@/engine/protection';
import { savings, standing } from '@/engine/standing';
import { totals } from '@/engine/totals';
import { CLIENT } from '@/plan/seed';
import { setupSteps } from '@/plan/setupSteps';
import { miniRet } from '@/ui/charts/mini';
import { head } from '@/ui/layout/pageHeader';
import { btn, nextStep, pill } from '@/ui/parts/basics';
import { dsec } from '@/ui/parts/folds';
import { attentionCount, highlights } from '@/ui/sections/highlights';
import { setupRows } from '@/ui/sections/setup';
import { month, state } from '@/ui/state/store';
import { esc } from '@/ui/utils/dom';
import { money, monthName, pct, sign } from '@/ui/utils/format';

export function dashView(){const s=state,t=totals(s),st=standing(s),sv=savings(s),p=protection(s),pr=projection(s),rm=retMonthly(s),gm=sum(s.goals,g=>g.monthly),mon=s.budget.filter(b=>!b.annual),yr=s.budget.filter(b=>b.annual),steps=setupSteps(s),done=steps.filter(x=>x[2]).length;
 const top=(a,n,f)=>a.slice().sort((x,y)=>f(y)-f(x)).slice(0,n),line=(l,v,c='')=>`<div class="row sline"><span>${l}</span><strong class="${c}">${v}</strong></div>`,big=(v,u='')=>`<div class="dbig">${v}${u?` <small>${u}</small>`:''}</div>`,
 box=(title,right,body,cls,action)=>`<div class="dbox ${cls}"><div class="row dtop"><h3>${title}</h3>${right}</div>${body}${action?`<div class="dfoot">${btn('Open',action,true,true)}</div>`:''}</div>`,
 prog=(share,ok)=>`<div class="prog"><i style="width:${Math.max(2,Math.min(100,share))}%;background:${ok?'var(--green)':share>=P.NEARLY?'var(--amber)':'var(--pink)'}"></i></div>`;
 const split=['Essential','Required','Additional'].map((k,i)=>[k,sum(mon.filter(b=>b.priority===k),b=>b.amount),['#8629ec','#b98af5','#ddc9fa'][i]]),biggest=top(mon,1,b=>b.amount)[0],due=yearlyPots(s,month).filter(x=>x.due&&x.months>0).sort((a,b)=>a.due.localeCompare(b.due))[0];
 const cash=`<div class="dcash">`+
  box('Basic monthly','',big(money(t.monthly),'/ month')+`<div class="split">${split.map(([k,v,c])=>v>0?`<i style="width:${v/Math.max(1,t.monthly)*100}%;background:${c}" title="${k}"></i>`:'').join('')}</div>`+split.map(([k,v,c])=>line(`<i class="sw" style="background:${c}"></i>${k}`,money(v))).join('')+(biggest&&biggest.amount>0?line('Biggest item',esc(biggest.name)+' · '+money(biggest.amount)):''),'tall acc-basic','budget')+
  box('Yearly allowance','',big(money(t.yearly*12),'a year')+line('Set aside each month',money(t.yearly))+top(yr,3,b=>b.amount).filter(b=>b.amount>0).map(b=>line(esc(b.name),money(b.amount*12))).join('')+(due?line('Next due',esc(due.name)+' · '+monthName(due.due)):''),'tall acc-yearly','pots')+
  box('Investing bucket',btn('Open','alloc',true,true),`<div class="dinv">${[['Each month',money(s.invest),''],['To goals',money(gm),''],['To retirement',money(rm),''],['Not given a job',money(unallocated(s)),unallocated(s)<-1?'negative':unallocated(s)>1?'neutral':''],['Share of income',pct(s.invest,t.gross),''],['Left over',money(t.buffer),sign(t.buffer)]].map(([l,v,c])=>`<div><span>${l}</span><b class="${c}">${v}</b></div>`).join('')}</div>`,'wide acc-invest','')+`</div>`+nextStep('spending');
 const net=`<div class="dnet">`+
  box('Assets','',big(money(st.assets))+(s.balances.length?top(s.balances,4,b=>b.amount).map(b=>line(esc(b.name),money(b.amount))).join('')+(s.balances.length>4?line('and '+(s.balances.length-4)+' more',''):''):`<p class="note">Nothing listed yet.</p>`)+line('<strong>Savings you can allocate</strong>',money(sv.free)),'tall2 acc-own','own')+
  box('Loans','',big(money(st.loans))+(s.loans.length?line('EMIs each month',money(st.emi))+line('EMIs as a share of income',pct(st.emi,t.gross),st.emiLoad>=P.EMI.high?'negative':st.emiLoad>=P.EMI.watch?'neutral':'positive')+top(s.loans,3,l=>l.amount).map(l=>line(esc(l.name),money(l.amount))).join(''):`<p class="note positive">No loans recorded.</p>`),'tall2 acc-loan','owe')+`</div>`+nextStep('debt');
 const gp=s.goals.map((g,i)=>({g,i,p:goalPlan(g,s)})).sort((a,b)=>a.g.year-b.g.year),retOk=pr.atRetirement>=pr.target,need=retNeed(s,pr),short=gp.filter(x=>!x.p.ok&&!x.g.hold).length+(retOk?0:1);
 const goals=`<div class="dgoals">`+
  box('Retirement',pill(t.gross<=0?['To fill in','']:retOk?['On course','good']:['A gap we can close','bad']),big(money(pr.atRetirement),'at age '+s.retire)+prog(pr.target?pr.atRetirement/pr.target*100:100,retOk)+line('Goal at age '+s.retire,money(pr.target))+line('Savings set aside',money(s.portfolio))+line('Monthly investing',money(Math.max(0,rm)))+line('Needed each month today',need===null?'More than income allows':money(need),need===null||need>Math.max(0,rm)?'negative':'positive')+miniRet(pr,s),'ret','gret')+
  gp.slice(0,4).map(({g,i,p})=>box(esc(g.name),pill(p.status),`<div class="dsub">${g.year}</div>`+big(money(p.value),(p.loan.on?'down payment of ':'of ')+money(p.target))+prog(p.share,p.ok)+line('Monthly investing',money(g.monthly))+line('Set aside',money(g.alloc)),'goal','gopen|'+i)).join('')+
  (gp.length<4?`<button class="dbox add" data-action="item:goal"><b>+ Add a goal</b><small>A home, a car, education, a wedding</small></button>`:'')+`</div>`+
  (gp.length>4?`<div class="foldfoot"><span>And ${gp.length-4} more goal${gp.length>5?'s':''}.</span>${btn('See all goals','goals',true,true)}</div>`:'')+nextStep('goals')+nextStep('retirement');
 const items=[['Emergency money',s.emergencyCash,p.emergency,'pem'],['Term cover',s.existingTerm,s.rec.term.amount??p.term,'pterm'],['Health cover',s.healthBase,s.rec.health.amount,'phealth']],inPlace=items.filter(x=>statusOf(x[1],x[2])[1]==='good').length;
 const prot=`<div class="dprot">${items.map(([l,h,w,f])=>`<button class="dmini" data-action="popen|${f}"><span class="row"><strong>${l}</strong>${pill(statusOf(h,w))}</span><span class="note">${h===null||h===undefined?'Not confirmed yet':(l==='Emergency money'?'Set aside ':'Held ')+money(h)+(l==='Emergency money'&&s.emergencyFund?' in '+esc(s.emergencyFund):'')} · ${w===null||w===undefined?'suggestion to come':'needs '+money(w)}</span></button>`).join('')}</div>`+nextStep('emergency')+nextStep('term')+nextStep('health');
 const risk=`<button class="dmini" data-action="risk"><span class="row"><strong>${s.risk.profile?esc(s.risk.profile):'Not completed yet'}</strong><span class="note">${s.risk.profile?'Edit':'Add'}</span></span><span class="note">${s.risk.note?esc(s.risk.note):'It guides the asset mix for each goal.'}</span></button>`+nextStep('risk');
 const setupSec=dsec('ds-setup',CLIENT?'How this plan was put together':'Set up your plan, in this order',done+' of '+steps.length+' done',setupRows(),'full'),lookCount=attentionCount('dash');
 return head('','Dashboard',CLIENT?'Your whole plan on one page. Start with At a glance: the numbers that matter, what needs attention and what is going well. Click any line to go to it.':'Your whole plan on one page. Work through the set-up steps and the sections fill in.',btn(CLIENT?'Edit next steps':'Add notes to self','next'))+
 `<div class="dgrid">`+
 (CLIENT?'':setupSec)+
 dsec('ds-high','At a glance',lookCount?`<span class="negative">${lookCount} need${lookCount>1?'':'s'} attention</span>`:'<span class="positive">All in order</span>',highlights(s),'full')+
 dsec('ds-cash','Cashflow','<span class="note">Income after tax</span> '+money(t.available)+' <small>/ month</small>',cash)+
 dsec('ds-net','Net worth',`<span class="${st.net<0?'negative':''}">${money(st.net)}</span>`,net)+
 dsec('ds-goals','Goals',(gp.length+1)+' goal'+(gp.length?'s':'')+(short&&t.gross>0?` · <span class="negative">${short} need${short>1?'':'s'} more</span>`:''),goals,'full')+
 dsec('ds-prot','Protection',inPlace+' of 3 in place',prot,'s3')+
 dsec('ds-risk','Risk profile',s.risk.profile?esc(s.risk.profile):'To be completed',risk,'s1')+(CLIENT?setupSec:'')+`</div>`;
}

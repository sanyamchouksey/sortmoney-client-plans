/* Screen 4: Goals & investing, a job for every rupee saved, then each goal's mix and funds. */

import { goalPlan, mixReturn, retMonthly, retNeed } from '@/engine/goals';
import { sum } from '@/engine/helpers';
import { projection } from '@/engine/projection';
import { protection } from '@/engine/protection';
import { savings } from '@/engine/standing';
import { CLIENT } from '@/plan/seed';
import { head } from '@/ui/layout/pageHeader';
import { btn, nextStep, pill } from '@/ui/parts/basics';
import { fold } from '@/ui/parts/folds';
import { kv, lrows, mIn, vc } from '@/ui/parts/rows';
import { fundsList } from '@/ui/sections/funds';
import { goalFold } from '@/ui/sections/goalFold';
import { mixEditor } from '@/ui/sections/mix';
import { state } from '@/ui/state/store';
import { esc } from '@/ui/utils/dom';
import { money } from '@/ui/utils/format';

export function investView(){const s=state,sv=savings(s),pr=projection(s),p=protection(s),rm=retMonthly(s),gm=sum(s.goals,g=>g.monthly),need=retNeed(s,pr),retOk=pr.atRetirement>=pr.target,rr=mixReturn(s.retMix);
 const alloc=lrows('minmax(0,1fr) 150px 150px',['Job','>Savings set aside ₹','>Monthly investing ₹'],[
  [`<span class="nm">Emergency money<small>needs ${money(p.emergency)}</small></span>`,mIn('data-alloc="emergency"',s.emergencyCash,'Savings set aside for emergency money','To confirm'),vc('—','m')],
  [`<span class="nm">Everyday float<small>kept in the bank for day-to-day spending</small></span>`,mIn('data-alloc="everyday"',s.everyday,'Savings kept for everyday spending'),vc('—','m')],
  [`<span class="nm">Retirement<small>gets the monthly investing goals don’t use</small></span>`,mIn('data-alloc="retirement"',s.portfolio,'Savings set aside for retirement'),vc(money(rm,true),rm<0?'negative':'')],
  ...s.goals.map((g,i)=>[`<span class="nm">${esc(g.name)}<small>${g.year} · needs ${money(goalPlan(g,s).then)}</small></span>`,mIn(`data-goal="${i}|alloc"`,g.alloc,'Savings set aside for '+g.name),mIn(`data-goal="${i}|monthly"`,g.monthly,'Monthly investing for '+g.name)]),
  [`<strong>Given a job</strong>`,vc(money(sv.used,true)+`<small>of ${money(sv.own,true)} saved</small>`),vc(money(Math.min(s.invest,gm+Math.max(0,rm)),true)+`<small>of ${money(s.invest,true)} a month</small>`)]],'one')+
  `<div class="leftline ${sv.left<-1?'bad':sv.left>1?'wait':'ok'}"><span>${sv.left<-1?'Given out beyond what is listed':'Savings left to allocate'}</span><b>${Math.abs(sv.left)<1?'Nothing. Every rupee has a job.':money(Math.abs(sv.left),true)}</b><small>${sv.left<-1?'The jobs add up to more than the savings under Savings & loans. Lower an amount, or add the missing account.':sv.left>1?'Give it to a job above, or add a goal for it.':''}</small></div>`+
  (rm<0?`<p class="note negative" style="margin:4px 0 0">The goals use ${money(-rm,true)} a month more than your monthly investing of ${money(s.invest,true)}. Lower a goal’s amount, or raise monthly investing under Cashflow → Personal details.</p>`:'')+
  `<div class="foldfoot"><span>Savings come from Savings & loans; monthly investing from Cashflow.</span><span class="inlineactions" style="margin:0">${btn('Open savings & loans','own',true,true)}${btn('Change monthly investing','inputs',true,true)}</span></div>`;
 const retire=fold('gret','Retirement','age '+s.retire+' · '+money(pr.target)+' needed',pill(retOk?['On course','good']:['A gap we can close','bad']),kv([['Age you stop working',mIn('data-detail="retire"',s.retire,'Age you stop working')],['Goal at age '+s.retire,vc(money(pr.target,true))],['Savings set aside',mIn('data-alloc="retirement"',s.portfolio,'Savings set aside for retirement')],['Investments at age '+s.retire,vc(money(pr.atRetirement,true))],['Monthly investing',vc(money(Math.max(0,rm),true),rm<0?'negative':'')],[retOk?'Ahead by':'Still to fund',vc(money(Math.abs(pr.target-pr.atRetirement),true),retOk?'positive':'negative')],['Rises every year by',vc(s.step+'%','m')],['Needed each month today',vc(need===null?'More than income allows':money(need,true),need===null||need>Math.max(0,rm)?'negative':'positive')]])+`<div class="grid two goalgrid"><div><h3>Asset mix</h3>${mixEditor('r',s.retMix,'Earns about '+rr.toFixed(1)+'% a year at the plan’s assumptions. The projection uses '+s.pre+'% while working'+(Math.abs(rr-s.pre)>1?'; bring the two in line here or under More assumptions.':'.'))}</div><div><h3>Funds</h3>${fundsList('r',rm,s.portfolio)}</div></div><div class="foldfoot"><span></span><span class="inlineactions" style="margin:0">${btn('More assumptions','assumptions',true,true)}${btn('See the projection','future',true,true)}</span></div>${nextStep('retirement')}`);
 return head('','Goals & investing','Give every rupee a job: first the savings you already have, then what you invest each month. Each goal then gets its own asset mix and funds.',btn('Add a goal','item:goal',false))+
 `<div class="planstats"><div><span>Savings you can allocate</span><b>${money(sv.own,true)}</b></div><div><span>Given a job</span><b>${money(sv.used,true)}</b></div><div><span>${sv.left<-1?'Given out beyond savings':'Left to allocate'}</span><b class="${sv.left<-1?'negative':sv.left>1?'neutral':'positive'}">${Math.abs(sv.left)<1?'Nothing':money(Math.abs(sv.left),true)}</b></div><div><span>Monthly investing</span><b>${money(s.invest,true)} <small>${s.goals.length?money(gm,true)+' to goals':'all to retirement'}</small></b></div></div>`+
 fold('risk','Risk profile','it guides the asset mix for each goal',s.risk.profile?esc(s.risk.profile):'To be completed',`<div class="foldfoot"><span>${s.risk.note?esc(s.risk.note):CLIENT?'We complete the risk assessment together; the result sets how much of each goal can sit in equity.':'Complete a risk assessment and record the result; it sets how much of each goal can sit in equity.'}</span>${btn(s.risk.profile?'Edit risk profile':'Add risk profile','risk',true,true)}</div>${nextStep('risk')}`)+
 fold('alloc','Give your savings and monthly investing a job','emergency, everyday, retirement and each goal',sv.left<-1?`<span class="negative">${money(-sv.left,true)} over</span>`:sv.left>1?money(sv.left,true)+'<small> left to allocate</small>':'<span class="positive">All allocated</span>',alloc)+
 `<div class="sectionhead tight"><h2>Your goals</h2><span class="inlineactions" style="margin:0"><span class="note">Quick add</span>${['A home','A car','Child’s education','A wedding','A big holiday'].map(n=>btn(n,'goal-new:'+encodeURIComponent(n),true,true)).join('')}</span></div>`+
 retire+s.goals.map((g,i)=>goalFold(g,i)).join('')+
 `<div class="foldfoot" style="margin-top:12px"><span>${s.goals.length?'Each goal has its own bucket, so one goal never borrows from another.':'Retirement is always here. Add the other things you are saving towards.'}</span>${btn('Add a goal','item:goal',false,true)}</div>${nextStep('goals')}`;
}

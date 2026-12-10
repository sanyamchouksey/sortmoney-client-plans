/* Screen 4: Goals & investing, a job for every rupee saved, then each goal's mix and funds. */
import { fromFunds, preOf } from '@/engine/helpers';

import { canInvest, goalPlan, mixReturn, retMonthly, retNeed, unallocated } from '@/engine/goals';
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
import { stepToggle } from '@/ui/sections/retirement';
import { goalFold, goalTiles } from '@/ui/sections/goalFold';
import { P } from '@/engine/parameters';
import { currentAge, statusOf } from '@/engine/helpers';
import { mixEditor } from '@/ui/sections/mix';
import { state } from '@/ui/state/store';
import { esc } from '@/ui/utils/dom';
import { money } from '@/ui/utils/format';

import { attentionCount, glance, tile } from '@/ui/sections/highlights';
export function investView(){const s=state,sv=savings(s),pr=projection(s),p=protection(s),rm=retMonthly(s),gm=sum(s.goals,g=>g.monthly),ul=unallocated(s),ci=canInvest(s),need=retNeed(s,pr),retOk=pr.atRetirement>=pr.target,rr=mixReturn(s.retMix);
 const monthly=`<h3 class="sub3" style="margin-top:6px">1. Monthly investing</h3>`+kv([['Contingency kept back',mIn('data-detail="contingency"',s.contingency??0,'Contingency kept back each month')],['Available to invest',vc(money(ci,true),ci<0?'negative':'')],['Monthly investing you will do',mIn('data-detail="invest"',s.invest,'Monthly investing you will do')]],'two')+(s.invest>ci+1?`<p class="note negative" style="margin:4px 0 0">That is ${money(s.invest-ci,true)} a month more than income allows. Lower it, or trim spending under Cashflow.</p>`:'')+`<h3 class="sub3">2. Allocation</h3>`;
 const tone=(ok,share)=>ok?'st-good':share>=P.NEARLY?'st-warn':'st-bad',em=statusOf(s.emergencyCash,p.emergency)[1],emc=em==='good'?'st-good':em==='warn'?'st-warn':em==='bad'?'st-bad':'',retShare=pr.target>0?pr.atRetirement/pr.target*100:100,needc=v=>vc(v,'m');
 const alloc=monthly+lrows('minmax(0,1fr) 130px 150px 150px',['Job','>Need','>Set aside ₹','>Monthly ₹'],[
  ['<span class="nm">Emergency money</span>',needc(money(p.emergency,true)),mIn(`data-alloc="emergency" class="${emc}"`,s.emergencyCash,'Savings set aside for emergency money','To confirm'),vc('—','m')],
  ['<span class="nm">Everyday float</span>',needc('—'),mIn('data-alloc="everyday"',s.everyday,'Savings kept for everyday spending'),vc('—','m')],
  ['<span class="nm">Retirement</span>',needc(money(pr.target)),mIn(`data-alloc="retirement" class="${tone(retOk,retShare)}"`,s.portfolio,'Savings set aside for retirement'),mIn('data-detail="retInvest"',s.retInvest??rm,'Monthly investing for retirement')],
  ...s.goals.map((g,i)=>{const q=goalPlan(g,s);return[`<span class="nm">${esc(g.name)}</span>`,needc(g.hold?'On hold':money(q.target)),mIn(`data-goal="${i}|alloc"${g.hold?'':` class="${tone(q.ok,q.share)}"`}`,g.alloc,'Savings set aside for '+g.name),mIn(`data-goal="${i}|monthly"`,g.monthly,'Monthly investing for '+g.name)]}),
  ['<span class="nm"><strong>Given a job</strong></span>','',vc(money(sv.used,true)+`<small>of ${money(sv.free,true)}</small>`),vc(money(rm+gm,true)+`<small>of ${money(s.invest,true)}</small>`)]],'one')+
  (Math.abs(sv.left)<1?'':`<div class="leftline ${sv.left<-1?'bad':sv.left>1?'wait':'ok'}"><span>${sv.left<-1?'Given out beyond what is listed':'Savings left to allocate'}</span><b>${money(Math.abs(sv.left),true)}</b></div>`)+
  (Math.abs(ul)<1?'':`<div class="leftline ${ul<-1?'bad':ul>1?'wait':'ok'}"><span>${ul<-1?'Given out beyond monthly investing':'Monthly investing left for other goals'}</span><b>${money(Math.abs(ul),true)+' a month'}</b></div>`)+
  `<div class="foldfoot"><span></span><span class="inlineactions" style="margin:0">${btn('Open savings & loans','own',true,true)}</span></div>`;
 const yr=2026+s.retire-currentAge(s);
 const retire=fold('gret','Retirement','',pill(retOk?['On course','good']:['A gap we can close','bad']),goalTiles([['Needed in '+yr,money(pr.target)],['Grows to',money(pr.atRetirement),retOk?'positive':'negative'],['Monthly SIP',money(Math.max(0,rm))],['Status',pill(retOk?['On course','good']:['A gap we can close','bad'])]])+`<h3 class="sub3">Funds</h3>${fundsList('r',rm,s.portfolio)}`+fold('grm','All the figures','','',kv([['Age you stop working',mIn('data-detail="retire"',s.retire,'Age you stop working')],['Needed at age '+s.retire,vc(money(pr.target,true))],['Savings set aside',mIn('data-alloc="retirement"',s.portfolio,'Savings set aside for retirement')],['Grows to',vc(money(pr.atRetirement,true))],['Monthly investing',mIn('data-detail="retInvest"',s.retInvest??rm,'Monthly investing for retirement')],[retOk?'Ahead by':'Still to fund',vc(money(Math.abs(pr.target-pr.atRetirement),true),retOk?'positive':'negative')],['Yearly raise in SIPs',stepToggle(s,true)],['SIP needed today',vc(need===null?'More than income allows':money(need,true),need===null||need>Math.max(0,rm)?'negative':'positive')]])+`<div class="goalgrid"><div><h3>Asset mix</h3>${mixEditor('r',s.retMix,'Earns about '+(fromFunds(s.retFunds)?preOf(s):rr).toFixed(1)+'% a year.')}</div></div><div class="foldfoot"><span></span><span class="inlineactions" style="margin:0">${btn('More assumptions','assumptions',true,true)}${btn('See the projection','future',true,true)}</span></div>`)+nextStep('retirement'));
 return head('','Goals & investing','',btn('Add a goal','item:goal',false))+
 fold('gl-goals','At a glance','investing, retirement and each goal',(()=>{const n=attentionCount('goals');return n?`<span class="negative">${n} need${n>1?'':'s'} attention</span>`:'<span class="positive">All in order</span>'})(),glance('goals',[tile('c-invest','Monthly investing',money(s.invest,true),Math.abs(ul)<1?'all given a job':ul>0?money(ul,true)+' not given a job':money(-ul,true)+' over','alloc'),tile('c-basic','Savings with a job',money(sv.used,true),Math.abs(sv.left)<1?'all of '+money(sv.free,true):sv.left>0?money(sv.left,true)+' still free':money(-sv.left,true)+' over','alloc'),tile(retOk?'s-good':'s-bad','Retirement at '+s.retire,money(pr.atRetirement),'of '+money(pr.target)+' needed','gret'),(()=>{const A=s.goals.filter(g=>!g.hold),on=A.filter(g=>goalPlan(g,s).ok).length,held=s.goals.length-A.length;return tile(!A.length?'s-none':on===A.length?'s-good':on*2>=A.length?'s-warn':'s-bad','Goals on track',A.length?on+' of '+A.length:'None yet',held?held+' on hold':A.length?'besides retirement':'add a home, a car, education','goals')})()]))+
 fold('risk','Risk profile','it guides the asset mix for each goal',s.risk.profile?esc(s.risk.profile):'To be completed',`<div class="foldfoot"><span>${s.risk.note?esc(s.risk.note):''}</span>${btn(s.risk.profile?'Edit risk profile':'Add risk profile','risk',true,true)}</div>${nextStep('risk')}`)+
 fold('alloc','Savings & SIP allocation','what you can invest, then emergency, everyday, retirement and each goal',sv.left<-1||ul<-1?'<span class="negative">Over-allocated</span>':sv.left>1||ul>1?'<span class="neutral">Left to allocate</span>':'<span class="positive">All allocated</span>',alloc)+
 `<div class="sectionhead tight"><h2>Your goals</h2><span class="inlineactions" style="margin:0"><span class="note">Quick add</span>${['A home','A car','Child’s education','A wedding','A big holiday'].map(n=>btn(n,'goal-new:'+encodeURIComponent(n),true,true)).join('')}</span></div>`+
 retire+s.goals.map((g,i)=>goalFold(g,i)).join('')+
 `<div class="foldfoot" style="margin-top:12px"><span></span>${btn('Add a goal','item:goal',false,true)}</div>${nextStep('goals')}`;
}

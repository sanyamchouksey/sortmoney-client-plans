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

/* The plan for a goal at a glance: what it is for, the monthly SIP and the funds it goes into. Everything else is
   under "All the figures". */
function goalTop(g,i,p){const L=p.loan,ul=unallocated(state);
 const tiles=[[L.on?'Down payment in '+g.year:'Needed in '+g.year,money(p.target)],['Monthly SIP',g.hold?'On hold':money(g.monthly)],['Status',pill(p.status)]];
 return `<div class="goaltop">${tiles.map(([l,v])=>`<div><span>${l}</span><b>${v}</b></div>`).join('')}</div>${ul<-1?`<p class="note negative" style="margin:0 0 8px">Monthly investing is over-allocated by ${money(-ul,true)}.</p>`:''}<h3 class="sub3">Funds</h3>${fundsList(i,g.monthly,g.alloc)}`}
export function goalFold(g,i){const s=state,p=goalPlan(g,s),L=p.loan;
 return fold('g'+i,esc(g.name),g.year+' · '+(L.on?money(p.target)+' down payment · loan for the rest':money(p.then)+' needed'),pill(p.status),goalTop(g,i,p)+fold('gm'+i,'All the figures','cost, savings, loan, asset mix and glide path','',kv([['Cost in today’s money',mIn(`data-goal="${i}|amount"`,g.amount,g.name+' cost today')],['Cost in '+g.year,vc(money(p.then,true))],['Year you need it',mIn(`data-goal="${i}|year"`,String(g.year),g.name+' year')],[`On hold?<small>paused for now, not counted as behind</small>`,sIn(`data-goal="${i}|hold"`,['No','Yes'],g.hold?'Yes':'No',g.name+' on hold')],['Take a loan for part of it?',sIn(`data-goal="${i}|loanOn"`,['No','Yes'],L.on?'Yes':'No',g.name+' loan')],...(L.on?[['Down payment you save for %',mIn(`data-goal="${i}|down"`,L.down,g.name+' down payment %')],['Down payment in '+g.year,vc(money(p.target,true))],['Loan rate % a year',mIn(`data-goal="${i}|rate"`,L.rate,g.name+' loan rate')],['Loan in '+g.year,vc(money(L.amount,true))],['Loan years',mIn(`data-goal="${i}|years"`,L.years,g.name+' loan years')],[`EMI each month<small>${L.from} to ${L.to}</small>`,vc(money(L.emi,true),'negative')]]:[]),[L.on?'Saved by then':'Savings and investing grow to',vc(money(p.value,true))],['Price rise every year %',mIn(`data-goal="${i}|inflation"`,g.inflation,g.name+' price rise','Plan’s '+s.inflation)],[p.ok?'Ahead by':'Still to fund',vc(money(Math.abs(p.gap),true),p.ok?'positive':'negative')],['Savings set aside',mIn(`data-goal="${i}|alloc"`,g.alloc,g.name+' savings set aside')],['Monthly investing',mIn(`data-goal="${i}|monthly"`,g.monthly,g.name+' monthly investing')],[`Suggested each month<small>advisor’s figure</small>`,mIn(`data-goal="${i}|suggest"`,g.suggest,g.name+' suggested monthly investing','Use the estimate')],['Working estimate each month',vc(p.need===null?'Due now':money(p.need,true),'m')],['Rises every year by',vc(stepOf(s)?stepOf(s)+'%':'Off','m')]])+monthlyNotes(g,p)+`${L.on?`<p class="note" style="margin:6px 0 0">The savings here only need to cover the down payment. From ${L.from}, the EMI comes out of what you can invest, and is drawn from investments after you stop working: the retirement projection includes it.</p>`:''}<div class="goalgrid"><div><h3>Asset mix</h3>${mixEditor(i,g.mix,'Earns about '+p.rate.toFixed(1)+'% a year at the plan’s assumptions. '+(p.n<=3?'With '+p.n+' year'+(p.n===1?'':'s')+' to go, most of it belongs in debt and cash.':p.n<=7?'Medium term: some equity, moving to debt as the date nears.':'Long term: more equity, moving to debt in the last few years.'))}</div></div>${glideChart(g)}`)+`<div class="foldfoot"><span>${g.note?esc(g.note):''}</span>${btn('Rename or remove','item-edit:goal:'+i,true,true)}</div>`)}

/* Under each goal's figures: how its monthly investing compares with what it is asked to get, and how much of the
   monthly investing is still free (or over-allocated). */
function monthlyNotes(g,p){const s=state,ul=unallocated(s),want=wantOf(p),out=[];
 if(g.hold)return`<div class="goalnotes"><p class="note"><strong>On hold.</strong> ${g.monthly>0?money(g.monthly,true)+' a month still goes here; set it to 0 to free it for other goals.':'Nothing is invested for it for now, and it isn’t counted as behind.'} Switch “On hold?” back to No to plan for it again.</p></div>`;
 if(want!==null&&g.monthly+1<want)out.push(`<p class="note negative">${money(want-g.monthly,true)} a month below the ${p.suggest!==null?'suggested':'estimated'} ${money(want,true)}.</p>`);
 else if(want!==null&&g.monthly>0)out.push(`<p class="note positive">Monthly investing meets the ${p.suggest!==null?'suggested':'estimated'} ${money(want,true)}.</p>`);
 if(p.suggest!==null&&p.need!==null&&p.suggest+1<p.need){const at=goalPlan({...g,monthly:p.suggest},s);out.push(`<p class="note">The suggested amount is below the working estimate of ${money(p.need,true)}: on its own it reaches about ${Math.round(at.share)}% of the ${p.loan.on?'down payment':'cost'} by ${g.year}.</p>`)}
 out.push(ul<-1?`<p class="note negative"><strong>Monthly investing is over-allocated by ${money(-ul,true)}.</strong> Retirement and the goals add up to more than the ${money(s.invest,true)} you invest each month. Lower an amount here or under “Give your savings and monthly investing a job”.</p>`:`<p class="note">${Math.abs(ul)<1?'All of your monthly investing has a job.':money(ul,true)+' a month of monthly investing is still free to allocate.'}</p>`);
 return`<div class="goalnotes">${out.join('')}</div>`}

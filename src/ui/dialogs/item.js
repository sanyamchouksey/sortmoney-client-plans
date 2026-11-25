/* Dialog: add or edit a goal or a document (what each kind of item holds, its form, and saving it). */

import { defMix, unallocated } from '@/engine/goals';
import { P } from '@/engine/parameters';
import { DOCP, KINDS, PURPOSES } from '@/plan/lists';
import { modal, nfield, select, tfield } from '@/ui/dialogs/modal';
import { btn } from '@/ui/parts/basics';
import { editing, folds, gsim, setEditing, state } from '@/ui/state/store';
import { toast } from '@/ui/utils/dom';
import { amt, money } from '@/ui/utils/format';

export const ITEM={goal:{list:'goals',title:'goal',blank:{name:'',amount:'',year:2031,inflation:'',note:'',alloc:0,monthly:0}},loan:{list:'loans',title:'loan',blank:{name:'',amount:'',emi:'',rate:''}},asset:{list:'balances',title:'asset',blank:{name:'',amount:'',kind:'Bank account',purpose:'Not assigned yet',date:'',note:''}},doc:{list:'docs',title:'document',blank:{purpose:DOCP[0][0],name:'',link:'',note:''}}};
export function openItem(kind,i,preset={}){const d=ITEM[kind],x=i>=0?state[d.list][i]:{...d.blank,...preset};setEditing({kind,i});
 const body=kind==='goal'?tfield('name','What is it for?',x.name,'','A home, a car, a wedding…')+nfield('amount','Cost in today’s money',x.amount,'It grows with your inflation assumption until the year you need it.')+nfield('year','Year you’ll need it',x.year,'',2027,2126)+nfield('inflation','Price rise each year %',x.inflation??'','Leave blank to use the plan’s '+state.inflation+'%. Education and medical costs often rise faster.',0,25)+nfield('alloc','Savings already set aside for it',x.alloc??0,'From the savings listed under Savings & loans.')+nfield('monthly','Monthly investing for it',x.monthly??0,freeLine(i))+tfield('note','Note',x.note)
 :kind==='loan'?tfield('name','Loan',x.name,'','Home loan, car loan…')+nfield('amount','Amount still to repay',x.amount)+nfield('emi','EMI each month',x.emi)+nfield('rate','Interest rate %',x.rate,'',0,40)
 :kind==='doc'?select('purpose','What it is for',DOCP.map(p=>p[0]),x.purpose)+tfield('name','Document',x.name,'','Term policy, Form 16, will…')+tfield('link','Link to the file',x.link,'A link that starts with https://, for example to your Google Drive. Leave blank if it is only on paper.','https://')+tfield('note','Note',x.note,'Where the original is kept, policy number, renewal date…')
 :tfield('name','Account or asset',x.name)+nfield('amount','Value today',x.amount)+select('kind','Type',KINDS,x.kind)+tfield('date','Value as of',x.date,'','5 Nov 2026')+tfield('note','Note',x.note);
 modal(i>=0?'Edit '+d.title:kind==='asset'?'Add an asset':'Add a '+d.title,`<div class="formgrid">${body}</div>${i>=0?`<div style="margin-top:18px">${btn('Remove this '+d.title,'item-del',true,true)}</div>`:''}`,'item',i>=0?'Save changes':'Add '+d.title)}
export function saveItem(f){const {kind,i}=editing,d=ITEM[kind],old=i>=0?state[d.list][i]:{},num=k=>{const v=amt(f.get(k));if(String(f.get(k)??'').trim()===''||!Number.isFinite(v)||v<0)throw Error('Please fill in each amount with zero or a positive number. You can type 15,00,000 or 15L.');return v},name=String(f.get('name')||'').trim();if(!name)throw Error('Please give it a name.');
 let x;if(kind==='goal'){let year=Math.round(num('year'));if(year<2027||year>2126)throw Error('Please choose a year from 2027 onwards.');x={name,amount:num('amount'),year,inflation:String(f.get('inflation')??'').trim()===''?null:Math.min(25,num('inflation')),note:String(f.get('note')||''),alloc:String(f.get('alloc')??'').trim()===''?0:num('alloc'),monthly:String(f.get('monthly')??'').trim()===''?0:num('monthly'),mix:old.mix||defMix(year-2026),loan:old.loan||{on:/\b(home|house|flat|apartment)\b/i.test(name),...P.LOAN},funds:old.funds||[],suggest:old.suggest??null}}
 else if(kind==='loan')x={name,amount:num('amount'),emi:num('emi'),rate:num('rate')};
 else if(kind==='doc'){let l=String(f.get('link')||'').trim();if(l&&!/^https:\/\//.test(l))throw Error('Please use a link that starts with https://, or leave it blank.');x={purpose:f.get('purpose'),name,link:l,note:String(f.get('note')||'')}}
 else x={name,amount:num('amount'),kind:f.get('kind'),purpose:old.purpose||PURPOSES[0],date:String(f.get('date')||''),note:String(f.get('note')||'')};
 if(kind==='goal'){const over=x.monthly-(unallocated(state)+(i>=0?old.monthly||0:0));if(over>1)setTimeout(()=>toast('Monthly investing is now over-allocated by '+money(over,true)+'. Lower this goal, retirement or another goal.'),50)}
 if(i>=0){state[d.list][i]=x;if(kind==='goal')delete gsim[i]}else{state[d.list].push(x);if(kind==='goal'){const n=state.goals.length-1;folds['g'+n]=true;folds['pj'+n]=true}if(kind==='doc')folds['d'+DOCP.findIndex(p=>p[0]===x.purpose)]=true}}

/* Under "Monthly investing for it": how much of the monthly investing is still free for this goal. The add-goal box
   updates it while typing (src/ui/events/typing.js) and warns before it is over-allocated. */
export function freeFor(i){return unallocated(state)+(i>=0?state.goals[i]?.monthly||0:0)}
function freeLine(i){const f=freeFor(i);return`<span id="f-monthly-left" data-free="${Math.round(f)}">${freeText(f,null)}</span>`}
export function freeText(free,typed){const s=state;if(typed!==null&&typed>free+1)return`<b class="negative">That is ${money(typed-Math.max(0,free),true)} a month more than is free. Monthly investing (${money(s.invest,true)}) would be over-allocated: lower this, or take some from retirement or another goal.</b>`;
 if(free<-1)return`<b class="negative">Monthly investing is already over-allocated by ${money(-free,true)}. Lower retirement or another goal first.</b>`;
 return`<b>${money(Math.max(0,free),true)} a month</b> of your ${money(s.invest,true)} monthly investing is free to allocate${typed>0?`; ${money(Math.max(0,free-typed),true)} would be left after this goal`:''}.`}

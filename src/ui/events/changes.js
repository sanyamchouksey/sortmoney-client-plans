/* What happens when a box is changed: every lilac box on the page, the month picker, tick boxes and the review. */

import { clone } from '@/engine/helpers';
import { loanOf } from '@/engine/loans';
import { LIQUID } from '@/plan/lists';
import { SEED } from '@/plan/seed';
import { validate } from '@/plan/validate';
import { listOf } from '@/ui/flow/lists';
import { render } from '@/ui/render';
import { gsim, month, persist, scenario, setMonth, setScenario, setState, state } from '@/ui/state/store';
import { toast } from '@/ui/utils/dom';
import { amt } from '@/ui/utils/format';

document.addEventListener('change',e=>{let el=e.target;if(planChange2(el))return;if(el.id==='takeaway'){state.notes[month]=el.value;persist()}if(el.id==='month'){setMonth(el.value);render()}if(el.dataset.done){state.done[el.dataset.done]=el.checked;persist()}if(el.id==='statements-sent'){state.sent[month]=el.checked;if(!el.checked)state.reviewed[month]=false;persist();render()}if(el.id==='review-complete'){state.reviewed[month]=el.checked;persist();render()}if(el.id==='scope'){setScenario(clone(scenario||state));scenario.scope=el.value;render()}});
export function focusSel(a){if(!a||!a.dataset)return null;const k=['li','detail','goal','alloc','mix','recf','pick','pot','budget','fund','payer'].find(k=>a.dataset[k]!==undefined);if(!k)return null;let sel=`[data-${k}="${CSS.escape(a.dataset[k])}"]`;if(a.dataset.field)sel+=`[data-field="${CSS.escape(a.dataset.field)}"]`;return sel}
export function planChange2(el){const d=el.dataset,raw=el.value,blank=raw.trim()==='',v=amt(raw),bad=m=>{toast(m);render();return true},yes=()=>{const a=document.activeElement,sel=a&&a!==el?focusSel(a):null;persist();render();if(sel){const n=document.querySelector(sel);n&&n.focus()}return true},num=()=>!blank&&Number.isFinite(v)&&v>=0;
 if(d.steptoggle!==undefined){state.stepOn=el.checked;if(scenario)scenario.stepOn=el.checked;return yes()}
 if(d.detail){const k=d.detail,next=clone(state);if(k==='name')next.name=raw.trim()||state.name;else if(k==='dob')next.dob=raw;else if(blank){if(SEED[k]===null)next[k]=null;else return bad('Please fill this in.')}else if(!num())return bad('Please enter zero or a positive number. You can type 15L or 1.2cr.');else next[k]=v;try{setState(validate(next))}catch(e){return bad(e.message)}return yes()}
 if(d.li){const [k,i,f]=d.li.split('|'),x=listOf(k)[+i];if(!x)return true;
  if(k==='budget'&&f==='name'){const nv=raw.trim().slice(0,60),old=x.name;if(!nv)return bad('Please give it a name.');if(state.budget.some((b,j)=>j!==+i&&b.name.toLowerCase()===nv.toLowerCase()))return bad('Another row already has that name.');x.name=nv;if(state.pots[old]){state.pots[nv]=state.pots[old];delete state.pots[old]}for(const r of state.records)if(r.category===old)r.category=nv;return yes()}
  if(['name','note','date','kind','priority'].includes(f)){if(f==='name'&&!raw.trim())return bad('Please give it a name.');x[f]=raw.trim().slice(0,f==='note'?200:80);return yes()}
  if(!num())return bad('Please enter zero or a positive amount. You can type 15L or 1.2cr.');if(f==='rate'&&v>40)return bad('Please check the interest rate.');x[f]=v;return yes()}
 if(d.pot){const [i,f]=d.pot.split('|'),b=state.budget[+i],p=state.pots[b.name]||(state.pots[b.name]={opening:null,due:''});if(f==='due'){if(raw&&!/^\d{4}-\d{2}$/.test(raw))return bad('Please choose a month.');p.due=raw}else{if(blank)p.opening=null;else if(!num())return bad('Please enter zero or a positive amount.');else p.opening=v}return yes()}
 if(d.payer!==undefined){const b=state.budget[+d.payer];if(!b||b.annual)return true;b.account=raw.startsWith('Stays in Salary')?'Salary account':'Basic spends account';return yes()}if(d.fund!==undefined){const b=state.budget[+d.fund];if(!b||!b.annual)return true;const f=LIQUID.find(n=>raw===n+' liquid fund'||raw.endsWith(' ('+n+')'));b.fund=f||'';return yes()}
 if(d.goal){const [i,f]=d.goal.split('|'),g=state.goals[+i];if(!g)return true;if(f==='hold'){g.hold=raw==='Yes';delete gsim[i];return yes()}if(f==='loanOn'){g.loan={...loanOf(g),on:raw==='Yes'};delete gsim[i];return yes()}if(['down','rate','years'].includes(f)){const lim={down:[0,100,'a down payment between 0 and 100%'],rate:[0,30,'an interest rate between 0 and 30%'],years:[1,30,'between 1 and 30 years']}[f];if(!num()||v<lim[0]||v>lim[1])return bad('Please use '+lim[2]+'.');g.loan={...loanOf(g),[f]:f==='years'?Math.round(v):v};delete gsim[i];return yes()}if(f==='suggest'&&blank){g.suggest=null;return yes()}if(f==='inflation'){if(blank){g.inflation=null;return yes()}if(!(v>=0&&v<=25))return bad('Please use a price rise between 0 and 25%.');g.inflation=v;return yes()}if(!num())return bad('Please enter zero or a positive amount. You can type 15L or 1.2cr.');if(f==='year'){const y=Math.round(v);if(y<2027||y>2126)return bad('Please choose a year from 2027 onwards.');g.year=y}else g[f]=v;delete gsim[i];return yes()}
 if(d.alloc){const k=d.alloc;if(k==='emergency'&&blank)state.emergencyCash=null;else if(!num())return bad('Please enter zero or a positive amount.');else if(k==='emergency')state.emergencyCash=v;else if(k==='everyday')state.everyday=v;else if(k==='retirement')state.portfolio=v;return yes()}
 if(d.mix){if(!num()||v>100)return bad('Please enter a share between 0 and 100.');(d.mix==='r'?state.retMix:state.goals[+d.mix].mix)[d.field]=v;return yes()}
 if(d.recf){const [k,f]=d.recf.split('|'),r=state.rec[k];if(f==='amount'){if(blank)r.amount=null;else if(!num())return bad('Please enter the cover as a positive amount, or leave it blank.');else r.amount=v}else if(f==='ranker'){const u=raw.trim();if(u&&!/^https:\/\//.test(u))return bad('The ranker link should start with https://');state.rankers[k]=u.slice(0,300)}else r.note=raw.trim().slice(0,400);return yes()}
 if(d.pick){const [k,i,f]=d.pick.split('|');state.rec[k].picks[+i][f]=raw.trim().slice(0,f==='why'?160:80);return yes()}
 return false}

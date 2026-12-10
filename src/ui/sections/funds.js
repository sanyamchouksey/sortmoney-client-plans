/* Goals & investing → the funds for a goal or for retirement. */

import { sum } from '@/engine/helpers';
import { FUNDKINDS } from '@/plan/lists';
import { CLIENT, SEED } from '@/plan/seed';
const fkey = n => String(n || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
/* the type shown is the one on Suggested funds (typed over there, or from the client's fund notes) */
const kindOf = f => state.fundInfo?.[fkey(f.name)]?.kind || Object.entries(SEED.fundNotes || {}).find(([k]) => fkey(k) === fkey(f.name))?.[1]?.kind || f.kind;
import { listFoot, lrows, mIn, nmc, sIn, tIn, vc, xBtn } from '@/ui/parts/rows';
import { editL, state } from '@/ui/state/store';
import { esc } from '@/ui/utils/dom';
import { money } from '@/ui/utils/format';

export function fundsList(o,monthly,saved){const k='f:'+o,ed=editL===k,funds=o==='r'?state.retFunds:state.goals[+o].funds,fm=sum(funds,f=>f.monthly),fv=sum(funds,f=>f.value),diff=(have,want)=>Math.abs(have-want)<1?'positive':have>want?'negative':'neutral';
 const body=!funds.length?`<p class="note" style="margin:6px 0 2px">${CLIENT?'The funds for this goal will be listed here once we have chosen them together.':'List the funds or products this goal’s money goes into.'}</p>`:lrows(ed?'minmax(0,1fr) 96px 88px 88px 30px':'minmax(0,1fr) 120px 90px 90px',['Fund','Type','>Monthly ₹','>Value ₹',...(ed?['']:[])],funds.map((f,j)=>ed?[tIn(`data-li="${k}|${j}|name"`,f.name,'Fund name'),sIn(`data-li="${k}|${j}|kind"`,FUNDKINDS,f.kind,f.name+' type'),mIn(`data-li="${k}|${j}|monthly"`,f.monthly,f.name+' monthly'),mIn(`data-li="${k}|${j}|value"`,f.value,f.name+' value'),xBtn(k,j,f.name)]:[nmc(f.name,f.note?f.name+', '+f.note:f.name),vc(esc(kindOf(f)),'m l'),vc(money(f.monthly,true)),vc(money(f.value,true))]).concat([[`<strong>Placed in funds</strong>`,'',vc(money(fm,true)+`<small>of ${money(Math.max(0,monthly),true)}</small>`,diff(fm,monthly)),vc(money(fv,true)+`<small>of ${money(saved,true)}</small>`,diff(fv,saved)),...(ed?['']:[])]]),'one');
 return '<div class="fundlist">'+body+'</div>'+listFoot(k,'',funds.length,'Add a fund')}

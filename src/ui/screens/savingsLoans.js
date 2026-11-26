/* Screen 2: Savings & loans, what the household owns and owes. */

import { savings, standing } from '@/engine/standing';
import { totals } from '@/engine/totals';
import { KINDS } from '@/plan/lists';
import { head } from '@/ui/layout/pageHeader';
import { btn, nextStep } from '@/ui/parts/basics';
import { fold } from '@/ui/parts/folds';
import { listFoot, lrows, mIn, nmc, sIn, tIn, xBtn } from '@/ui/parts/rows';
import { editL, state } from '@/ui/state/store';
import { money, pct } from '@/ui/utils/format';

import { attentionCount, glance, tile } from '@/ui/sections/highlights';
import { P } from '@/engine/parameters';
export function ownView(){const s=state,st=standing(s),sv=savings(s),ea=editL==='assets',el=editL==='loans';
 const assets=!s.balances.length?`<p class="note" style="margin:12px 0 4px">Nothing listed yet. Add bank accounts, deposits and investments to see your net worth.</p>`:!ea?lrows('minmax(0,1fr) 128px 112px',['Account or asset','Type','>Value ₹'],s.balances.map((b,i)=>[nmc(b.name,b.note?b.name+' · '+b.note:b.name),sIn(`data-li="assets|${i}|kind"`,KINDS,b.kind,b.name+' type'),mIn(`data-li="assets|${i}|amount"`,b.amount,b.name+' value')])):lrows('minmax(0,1.2fr) 128px 112px 100px minmax(0,1fr) 30px',['Account or asset','Type','>Value ₹','As of','Note',''],s.balances.map((b,i)=>[tIn(`data-li="assets|${i}|name"`,b.name,'Name of '+b.name),sIn(`data-li="assets|${i}|kind"`,KINDS,b.kind,b.name+' type'),mIn(`data-li="assets|${i}|amount"`,b.amount,b.name+' value'),tIn(`data-li="assets|${i}|date"`,b.date,b.name+' value as of','5 Nov 2026'),tIn(`data-li="assets|${i}|note"`,b.note,b.name+' note'),xBtn('assets',i,b.name)]),'one');
 const loans=!s.loans.length?`<p class="note" style="margin:12px 0 4px">No loans recorded. Home, car, education and personal loans go here.</p>`:lrows(el?'minmax(0,1fr) 112px 100px 72px 30px':'minmax(0,1fr) 112px 100px 72px',['Loan','>Still to repay ₹','>EMI / month ₹','>Rate %',...(el?['']:[])],s.loans.map((l,i)=>[el?tIn(`data-li="loans|${i}|name"`,l.name,'Name of '+l.name):nmc(l.name),mIn(`data-li="loans|${i}|amount"`,l.amount,l.name+' still to repay'),mIn(`data-li="loans|${i}|emi"`,l.emi,l.name+' EMI'),mIn(`data-li="loans|${i}|rate"`,l.rate,l.name+' interest rate'),...(el?[xBtn('loans',i,l.name)]:[])]),'one');
 return head('','Savings & loans','A stock-take of what you own and what you owe today. The savings listed here are what you give jobs to under Goals & investing.')+
 fold('gl-own','At a glance','what you own, what you owe, and what to look at',(()=>{const n=attentionCount('own');return n?`<span class="negative">${n} need${n>1?'':'s'} attention</span>`:'<span class="positive">All in order</span>'})(),glance('own',[tile(st.net<0?'s-bad':'c-net','Net worth',money(st.net,true),'assets less loans','own'),tile('c-salary','Assets',money(st.assets,true),s.balances.length+' listed','own'),tile(s.loans.length?(st.emiLoad>=P.EMI.high?'s-bad':st.emiLoad>=P.EMI.watch?'s-warn':'s-loan'):'s-good','Loans',money(st.loans,true),s.loans.length?'EMIs '+money(st.emi,true)+' a month':'none recorded','owe'),tile('c-basic','Savings you can allocate',money(sv.free,true),'after '+money(sv.emergency,true)+' emergency','alloc')]))+
 fold('own','Assets',s.balances.length+' listed · hover a name to see its note',money(st.assets,true),assets+listFoot('assets',ea?'Property and deposits you have paid count towards net worth, but not towards savings you can allocate.':'Change a value or type here. Use Edit list to rename, add a note or remove an account.',s.balances.length,'Add an asset'))+
 fold('owe','Loans',s.loans.length?s.loans.length+' listed · EMIs '+money(st.emi,true)+' a month':'no loans recorded',money(st.loans,true),loans+listFoot('loans',s.loans.length?'EMIs are '+pct(st.emi,totals(s).gross)+' of income.':'',s.loans.length,'Add a loan')+nextStep('debt'))+
 `<div class="foldfoot" style="margin-top:12px"><span>${Math.abs(sv.left)<1?'Every rupee of savings has a job.':sv.left>0?money(sv.left,true)+' of savings is waiting for a job.':'The jobs given out add up to '+money(-sv.left,true)+' more than the savings listed here.'}</span>${btn('Allocate savings','alloc',true,true)}</div>`;
}

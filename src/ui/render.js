/* Draws the page into #app: the side panel, the top bar with the planning month, and the open screen. */

import { CLIENT, SOURCE, SEED } from '@/plan/seed';
import { logoHTML } from '@/ui/layout/logo';
import { logoV2 } from '@/ui/layout/logoV2';
import { drawThread, nextView } from '@/ui/screens/nextSteps';
import { link } from '@/ui/parts/basics';
import { appendixView } from '@/ui/screens/appendix';
import { cashView } from '@/ui/screens/cashflow';
import { dashView } from '@/ui/screens/dashboard';
import { investView } from '@/ui/screens/goals';
import { future } from '@/ui/screens/projections';
import { fundsView } from '@/ui/screens/funds';
import { invFundsView, invProjView } from '@/ui/screens/investOnly';
import { protectionView } from '@/ui/screens/protection';
import { ownView } from '@/ui/screens/savingsLoans';
import { month, state, syncNote, view } from '@/ui/state/store';
import { $, esc } from '@/ui/utils/dom';
import { monthName } from '@/ui/utils/format';

export function render(){const V2=SEED.theme==='v2',LOGO=(c)=>V2?logoV2(c):logoHTML(c);document.documentElement.classList.toggle('v2',V2);const steps=[['cash','Cashflow'],['own','Savings & loans'],['protect','Protection'],['goals','Goals & investing'],['proj','Projections'],['funds','<span class="nav-long">Suggested funds</span><span class="nav-short">Funds</span>'],...(SEED.inv?.stp?[['next','<span class="nav-long">Next steps</span><span class="nav-short">Next</span>']]:[])],off=id=>SEED.investOnly&&!['proj','funds','next','appendix'].includes(id),b=(id,label,n)=>`<button data-view="${id}" class="${view===id?'active':''} ${off(id)?'off':''}" ${off(id)?'title="A sample, to show how a full plan is made: not part of this plan"':''} ${view===id?'aria-current="page"':''}>${n?`<span class="stepno">${n}</span>`:''}${label}</button>`;$('#app').innerHTML=(h=>V2?h.replace(/ · /g,', ').replace(/·/g,','):h)(`<aside><div class="brand">${LOGO()}</div><nav>${b('dash','Dashboard')}${steps.map(([id,l],i)=>b(id,l,i+1)).join('')}${b('appendix','Appendix')}</nav><div class="sidebottom"><strong>${esc(state.name)}</strong>${CLIENT?`${SEED.sample?'A sample plan by sort.money<br>Made-up figures, for illustration':'Plan prepared by '+(V2?'sortmoney':'sort.money')+'<br>Figures as of '+esc(SEED.asOf||'5 Nov 2026')}${SOURCE?`<div style="margin-top:12px">${link(SOURCE,'Source workbook')}</div>`:''}`:'Your own working copy'}<p style="margin-top:12px" data-sync aria-live="polite">${esc(syncNote)}</p></div></aside><main><div class="topbar">${LOGO('mobile-logo')}<span class="topcaption">${esc(state.name)}</span><select id="month" aria-label="Planning month">${Array.from({length:24},(_,i)=>{let d=new Date(2026,10+i,2),m=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0');return`<option ${m===month?'selected':''} value="${m}">${monthName(m)}${state.months&&state.months[m]?' (own figures)':''}</option>`}).join('')}</select></div><div id="content">${off(view)?`<div class="samplenote"><b>Sample screen.</b> This shows how ${V2?'sortmoney':'sort.money'} builds a full plan, with made-up figures. ${esc(state.name)}’s plan covers investments only: see <button data-view="funds">Suggested funds</button> and <button data-view="proj">Projections</button>.</div><div class="sample-screen">`:''}${({dash:dashView,cash:cashView,own:ownView,protect:protectionView,goals:investView,proj:SEED.investOnly?invProjView:future,funds:SEED.investOnly?invFundsView:fundsView,next:nextView,appendix:appendixView}[view])()}${off(view)?'</div>':''}</div><div class="footer-note"><span>${CLIENT?'These are planning estimates. We’ll go through the assumptions together before you act on them.':'These are planning estimates, not advice. Check the assumptions before you act on them.'}</span>${CLIENT?`<span>${link(SOURCE,'Source workbook')}</span>`:''}</div></main>`);drawThread();if(V2&&matchMedia('(max-width:600px)').matches){const a=document.querySelector('nav button.active'),n=a&&a.parentElement;if(n)n.scrollLeft=a.offsetLeft-(n.clientWidth-a.offsetWidth)/2}}

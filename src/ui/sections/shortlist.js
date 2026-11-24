/* Protection → the insurer shortlist for term and health cover. */

import { CLIENT } from '@/plan/seed';
import { btn, link } from '@/ui/parts/basics';
import { lrows, tIn, vc } from '@/ui/parts/rows';
import { editL, state } from '@/ui/state/store';
import { esc } from '@/ui/utils/dom';

export function picksList(k){const r=state.rec[k],ed=editL==='pk|'+k,picks=r.picks.map((x,i)=>({x,i})),filled=picks.filter(p=>p.x.insurer),url=state.rankers[k];
 const body=ed?lrows('24px minmax(0,.8fr) minmax(0,1fr) minmax(0,1.6fr)',['','Insurer','Plan','Why it’s here'],picks.map(({x,i})=>[vc(i+1,'m'),tIn(`data-pick="${k}|${i}|insurer"`,x.insurer,'Insurer '+(i+1)),tIn(`data-pick="${k}|${i}|plan"`,x.plan,'Plan '+(i+1)),tIn(`data-pick="${k}|${i}|why"`,x.why,'Reason '+(i+1))]),'one')+lrows('minmax(0,200px) minmax(0,1fr)',null,[[`<span class="nm">Link to the ranker</span>`,tIn(`data-recf="${k}|ranker"`,url,'Link to the ranker','https://')],[`<span class="nm">A line to show with it</span>`,tIn(`data-recf="${k}|note"`,r.note,'A line to show with it')]],'one')
  :filled.length?lrows('24px minmax(0,.8fr) minmax(0,1fr) minmax(0,1.6fr)',['','Insurer','Plan','Why it’s here'],filled.map(({x},j)=>[vc(j+1,'m'),`<strong>${esc(x.insurer)}</strong>`,`<span>${esc(x.plan)}</span>`,`<span class="note">${esc(x.why)}</span>`]),'one'):`<p class="note" style="margin:8px 0 2px">${CLIENT?'Up to five insurers will be listed here once we’ve been through the options together.':'List up to five insurers you are weighing up.'}</p>`;
 return`<h3 class="sub3">Shortlist</h3>${r.note&&!ed?`<p class="recnote">${esc(r.note)}</p>`:''}${body}<div class="foldfoot"><span>${url?link(url,k==='term'?'Compare term plans in the ranker':'Compare health plans in the ranker'):''}</span>${btn(ed?'Done':'Edit shortlist','edit|pk|'+k,!ed,true)}</div>`}

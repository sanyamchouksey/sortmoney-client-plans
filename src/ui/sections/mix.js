/* Goals & investing → the asset-mix bar and boxes for a goal or for retirement. */

import { mixTotal } from '@/engine/goals';
import { MIXCOL, MIXKEYS } from '@/plan/lists';

export function mixEditor(o,m,rateNote=''){let tot=mixTotal(m);return`<div class="mixbar" role="img" aria-label="Asset mix">${MIXKEYS.map(([k,l],i)=>m[k]>0?`<i style="width:${m[k]/Math.max(1,tot)*100}%;background:${MIXCOL[i]}" title="${l} ${m[k]}%"></i>`:'').join('')}</div><div class="mixgrid">${MIXKEYS.map(([k,l],i)=>`<div><label for="mix-${o}-${k}"><i style="background:${MIXCOL[i]}"></i>${l} %</label><input id="mix-${o}-${k}" data-mix="${o}" data-field="${k}" inputmode="decimal" value="${m[k]}"></div>`).join('')}</div><p class="note ${tot===100?'':'negative'}" style="margin:6px 0 0">${tot===100?rateNote:'The mix adds up to '+tot+'%. It needs to total 100%.'}</p>`}

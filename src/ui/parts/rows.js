/* List rows (the look of the monthly spending list) and the boxes inside them: amounts, text, choices, remove buttons. */

import { btn } from '@/ui/parts/basics';
import { editL } from '@/ui/state/store';
import { esc } from '@/ui/utils/dom';
import { fmtIn } from '@/ui/utils/format';
import { QUIET } from '@/ui/parts/quiet';

export function lrows(cols,head,rows,mode='auto'){const r=rows.map(c=>`<div class="lrow"${c.style?` style="${c.style}"`:''}>${c.join('')}</div>`),h=head?`<div class="lrow h">${head.map(x=>`<span${x[0]==='>'?' class="r"':''}>${x.replace(/^>/,'')}</span>`).join('')}</div>`:'',two=mode==='two'||(mode==='auto'&&r.length>=6);if(!two)return`<div class="lrows one" style="--cols:${cols}"><div>${h}${r.join('')}</div></div>`;const half=Math.ceil(r.length/2);return`<div class="lrows" style="--cols:${cols}"><div>${h}${r.slice(0,half).join('')}</div><div>${h}${r.slice(half).join('')}</div></div>`}
export function nmc(t,title=''){return`<span class="nm" title="${esc(title||t)}">${esc(t)}</span>`}
export function vc(t,c=''){return`<span class="v ${c}">${t}</span>`}
export function mIn(attr,v,label,ph=''){return`<input ${attr} aria-label="${esc(label)}" inputmode="decimal" autocomplete="off" value="${fmtIn(v)}" placeholder="${esc(ph)}">`}
export function tIn(attr,v,label,ph='',type='text'){return`<input ${attr} aria-label="${esc(label)}" type="${type}" maxlength="200" autocomplete="off" value="${esc(v??'')}" placeholder="${esc(ph)}">`}
export function sIn(attr,opts,v,label){return`<select ${attr} aria-label="${esc(label)}">${opts.map(o=>`<option value="${esc(o)}" ${o===v?'selected':''}>${esc(o)}</option>`).join('')}</select>`}
export function xBtn(k,i,label){return`<button class="x" data-action="del|${k}|${i}" aria-label="Remove ${esc(label)}" title="Remove">×</button>`}
export function listFoot(k,text,has=true,addLabel='Add an item'){const ed=editL===k;return`<div class="foldfoot"><span>${QUIET?'':text}</span><span class="inlineactions" style="margin:0">${btn(addLabel,'add|'+k,true,true)}${has?btn(ed?'Done':'Edit list','edit|'+k,!ed,true):''}</span></div>`}
export function kv(rows,mode='two'){return lrows('minmax(0,1fr) 150px',null,rows.map(([l,c])=>{const r=[`<span class="nm">${l}</span>`,c];if(/class="v wide/.test(c))r.style='--cols:minmax(0,1fr) auto';return r}),mode)}

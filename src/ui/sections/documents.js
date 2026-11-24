/* Appendix → Documents: a pointer to every paper the plan depends on, grouped by what it is for. */

import { DOCP } from '@/plan/lists';
import { CLIENT, FOLDER } from '@/plan/seed';
import { btn, link, note } from '@/ui/parts/basics';
import { fold } from '@/ui/parts/folds';
import { state } from '@/ui/state/store';
import { esc } from '@/ui/utils/dom';

export function docsView(){const s=state;return`<section class="panel"><h2>Documents</h2>${note('Keep a pointer to every paper the plan depends on, grouped by what it is for, so the family can find it in a hurry.')}${note('This page stores the name, a link and a note for each paper. The files themselves stay in your own Drive or folder, so nothing sensitive is kept inside this page.')}${CLIENT?`<div class="inlineactions">${link(FOLDER,'Open the shared folder')}</div>`:''}</section>`+DOCP.map(([p,hint],k)=>{let list=s.docs.map((d,i)=>({d,i})).filter(x=>x.d.purpose===p);return fold('d'+k,p,hint,list.length?list.length+' added':'<span class="note">none yet</span>',(list.length?`<div class="tablewrap"><table><tbody>${list.map(({d,i})=>`<tr><td><strong>${esc(d.name)}</strong>${d.note?`<br><span class="note">${esc(d.note)}</span>`:''}</td><td class="num">${d.link?link(d.link,'Open'):'<span class="note">no link</span>'} ${btn('Edit','item-edit:doc:'+i,true,true)}</td></tr>`).join('')}</tbody></table></div>`:'')+`<div class="inlineactions" style="margin:10px 0 4px">${btn('Add a document','doc-new:'+k,true,true)}</div>`)}).join('')}

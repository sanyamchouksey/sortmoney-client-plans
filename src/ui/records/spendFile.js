/* Cashflow → "Add the file": reads the spending file made from the prompt and offers to fill in the matching rows. */

import { sum } from '@/engine/helpers';
import { modal } from '@/ui/dialogs/modal';
import { note } from '@/ui/parts/basics';
import { setPending, state } from '@/ui/state/store';
import { esc, toast } from '@/ui/utils/dom';
import { money } from '@/ui/utils/format';

export function spendImport(){let input=document.createElement('input');input.type='file';input.accept='.json,application/json';input.onchange=async()=>{try{let o=JSON.parse(await input.files[0].text()),m=o&&o.monthly_average;if(!o||!o.sort_money_spending||!m||typeof m!=='object')throw Error('This doesn’t look like the spending file. Please use the file made from the prompt.');let norm=k=>String(k).toLowerCase().replace(/&/g,'and').replace(/[^a-z0-9]+/g,' ').trim(),got=Object.fromEntries(Object.entries(m).map(([k,v])=>[norm(k),Number(v)])),hits=state.budget.map((b,i)=>({i,v:got[norm(b.name)]})).filter(x=>Number.isFinite(x.v)&&x.v>=0),names=new Set(state.budget.map(b=>norm(b.name))),extra=Object.keys(m).filter(k=>!names.has(norm(k)));if(!hits.length)throw Error('None of the categories in this file match the spending plan.');setPending({hits});modal('Fill in your spending?',`<div class="grid three"><div><span class="note">Categories matched</span><div class="money small">${hits.length} of ${state.budget.length}</div></div><div><span class="note">Total each month</span><div class="money small">${money(sum(hits,x=>x.v),true)}</div></div><div><span class="note">Months covered</span><div class="money small">${esc(o.months_covered??'—')}</div></div></div>${extra.length?note('Left out, because the name doesn’t match a category: '+esc(extra.join(', '))+'.'):''}${note('This replaces the amounts in the matched rows. Priorities stay as they are until you change them.')}`,'spend','Fill in '+hits.length+' rows')}catch(e){toast(e.message)}};input.click();}

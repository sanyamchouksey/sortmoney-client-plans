/* Restore a backup (.json) or import prepared records (.csv): pick the file, check it, then ask before changing anything. */

import { importRows } from '@/plan/csv';
import { validate } from '@/plan/validate';
import { modal } from '@/ui/dialogs/modal';
import { note } from '@/ui/parts/basics';
import { pending, setPending, state } from '@/ui/state/store';
import { esc, toast } from '@/ui/utils/dom';

export function chooseFile(a){let input=document.createElement('input');input.type='file';input.accept=a==='restore'?'.json':'.csv';input.onchange=async()=>{try{let text=await input.files[0].text();if(a==='restore'){setPending(validate(JSON.parse(text)));modal('Restore this backup?',note('This replaces the current browser copy with '+pending.records.length+' records and the saved assumptions. If you’d like to keep the current copy, download a backup of it first.'),'restore','Restore backup')}else{setPending(importRows(text,state));modal('Look over the import',`<div class="grid three"><div><span class="note">Ready to add</span><div class="money small">${pending.valid.length}</div></div><div><span class="note">Already here, skipped</span><div class="money small">${pending.duplicates}</div></div><div><span class="note">Set aside for a look</span><div class="money small">${pending.held.length}</div></div></div>${pending.held.map(x=>note('Row '+x.row+': '+esc(x.reason))).join('')}${note('Only the ready rows will be added. Rows set aside aren’t imported — we’ll sort those out together. Nothing in your spending plan changes.')}`,'import','Add '+pending.valid.length+' records')}}catch(e){toast(e.message)}};input.click();}

/* Dialog: next steps (or notes to self), one line for each part of the plan. */

import { NEXT } from '@/plan/lists';
import { CLIENT } from '@/plan/seed';
import { modal, tfield } from '@/ui/dialogs/modal';
import { note } from '@/ui/parts/basics';
import { state } from '@/ui/state/store';

export function openNext(){modal(CLIENT?'Next steps':'Notes to self',`${note('One line for each part of the plan. Leave a line blank to hide it.')}<div class="formgrid" style="grid-template-columns:1fr">${NEXT.map(([k,l])=>tfield('n_'+k,l,state.next[k])).join('')}</div>`,'next')}

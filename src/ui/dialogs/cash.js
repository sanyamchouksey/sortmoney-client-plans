/* Dialog: add a cash purchase to the month's records. */

import { field, modal, select } from '@/ui/dialogs/modal';
import { month, state } from '@/ui/state/store';

export function openCash(){return modal('Add a cash purchase',`<div class="formgrid"><div class="field"><label for="f-date">Date</label><input id="f-date" name="date" type="date" value="${month}-01" required></div>${field('amount','Amount spent',null,'Any amount above zero.',.01)}${select('category','Spending category',state.budget.map(b=>b.name),'Groceries')}<div class="field"><label for="f-description">Description</label><input id="f-description" name="description" placeholder="What was it for?" maxlength="200"></div></div>`,'cash','Add purchase')}

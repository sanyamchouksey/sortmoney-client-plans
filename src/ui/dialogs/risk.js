/* Dialog: the risk profile and a note about it. */

import { RISKS } from '@/plan/lists';
import { modal, select, tfield } from '@/ui/dialogs/modal';
import { state } from '@/ui/state/store';

export function openRisk(){modal('Risk profile',`<div class="formgrid">${select('risk_profile','Risk profile',RISKS,state.risk.profile||RISKS[0])}${tfield('risk_note','Note',state.risk.note,'For example, what it means for the mix of investments.')}</div>`,'risk')}

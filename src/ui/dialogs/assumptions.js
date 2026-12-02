/* Dialog: "More assumptions", returns, growth and ages tried as a scenario. */

import { fromFunds, preOf } from '@/engine/helpers';
import { field, modal } from '@/ui/dialogs/modal';
import { scenario, state } from '@/ui/state/store';

export function openAssumptions(){let s=scenario||state;modal('Explore the assumptions',`<div class="formgrid">${field('step','Yearly raise in SIPs, when switched on %',s.step,'Grows the target; actual contributions depend on available income.',0,30)}${field('pre','Return while working %',s.pre,fromFunds(s.retFunds)?'Not used now: the retirement funds’ expected returns in Suggested funds give '+preOf(s).toFixed(1)+'%.':'Effective annual return; compounded monthly.',0,30)}${field('post','Return after retirement %',s.post,'Applied after the year’s withdrawal.',0,30)}${field('end','Plan until age',s.end,'Later than the retirement age.',s.retire+1,110)}${field('inflation','Living-cost inflation %',s.inflation,'Grows all household spending.',0,25)}${field('incomeGrowth','Annual income growth %',s.incomeGrowth,'Until the chosen stop-work age.',0,25)}${field('retIncome','Other retirement income / month',s.retIncome,'In today’s money; grows with inflation.')} ${field('portfolio','Starting retirement investments',s.portfolio)}</div>`,`assumptions`,'Explore scenario')}

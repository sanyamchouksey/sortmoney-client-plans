/* The set-up steps, in order (the dashboard's "How this plan was put together"): wording, when each counts as done, and where it opens. */

import { unallocated } from '@/engine/goals';
import { sum } from '@/engine/helpers';
import { savings } from '@/engine/standing';
import { totals } from '@/engine/totals';

export function setupSteps(s){let t=totals(s),sv=savings(s),funds=s.retFunds.length+sum(s.goals,g=>g.funds.length);return[
 ['Income and your details','Who the plan is for, what comes in, and tax.',t.gross>0,'cash','cdetails'],
 ['Spending plan','Monthly spending and the yearly pots.',t.spending>0,'cash','monthly'],
 ['What you own and owe','Accounts, deposits, investments and loans.',s.balances.length>0,'own',''],
 ['Emergency money','How many months to keep, and how much is set aside.',s.emergencyCash!==null,'protect','pem'],
 ['Term and health cover','The cover you hold today, and the shortlist.',s.existingTerm!==null&&s.healthBase!==null,'protect','pterm'],
 ['Risk profile','How much ups and downs suit you.',!!s.risk.profile,'goals','risk'],
 ['Goals, and a job for every rupee saved','Add goals, then allocate savings and monthly investing.',s.goals.length>0&&Math.abs(sv.left)<1&&Math.abs(unallocated(s))<1,'goals','alloc'],
 ['Asset mix and funds','Choose the mix for each goal, then the funds.',funds>0,'goals','gret'],
 ['Projections','See every goal carried forward, and try what-ifs.',!!s.done.projSeen,'proj','']]}

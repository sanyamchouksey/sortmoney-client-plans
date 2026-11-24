/* Net worth (assets less loans, EMI load) and the savings that can be given a job. */

import { sum } from '@/engine/helpers';
import { totals } from '@/engine/totals';
import { LOCKED } from '@/plan/lists';

export function standing(s){let assets=sum(s.balances,b=>b.amount),loans=sum(s.loans,l=>l.amount),emi=sum(s.loans,l=>l.emi),gross=totals(s).gross;return{assets,loans,emi,net:assets-loans,emiLoad:gross?emi/gross*100:0}}
/* Savings: own = accounts and investments (not property or deposits paid); emergency money is set aside first, so
   free = what is left to give jobs to; used = what everyday, retirement and the goals have; left = free - used. */
export function savings(s){let own=sum(s.balances.filter(b=>!LOCKED.includes(b.kind)),b=>b.amount),emergency=s.emergencyCash||0,free=own-emergency,used=s.everyday+s.portfolio+sum(s.goals,g=>g.alloc);return{own,emergency,free,used,left:free-used}}

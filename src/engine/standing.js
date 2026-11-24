/* Net worth (assets less loans, EMI load) and the savings that can be given a job. */

import { sum } from '@/engine/helpers';
import { totals } from '@/engine/totals';
import { LOCKED } from '@/plan/lists';

export function standing(s){let assets=sum(s.balances,b=>b.amount),loans=sum(s.loans,l=>l.amount),emi=sum(s.loans,l=>l.emi),gross=totals(s).gross;return{assets,loans,emi,net:assets-loans,emiLoad:gross?emi/gross*100:0}}
export function savings(s){let own=sum(s.balances.filter(b=>!LOCKED.includes(b.kind)),b=>b.amount),used=(s.emergencyCash||0)+s.everyday+s.portfolio+sum(s.goals,g=>g.alloc);return{own,used,left:own-used}}

/* Recorded spending for one month (expenses less refunds), from the imported records. */

import { sum } from '@/engine/helpers';

export function actuals(s,month){let rows=s.records.filter(x=>x.date.startsWith(month)),spending=sum(rows.filter(x=>['Expense','Refund'].includes(x.flow)),x=>x.amount*(x.flow==='Refund'?-1:1));return{rows,spending,complete:!!s.sent[month]&&!!s.reviewed[month]&&rows.length>0}}

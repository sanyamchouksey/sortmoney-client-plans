/* Appendix → Monthly review → "Download monthly summary": a short text file for the month. */

import { actuals } from '@/engine/actuals';
import { effective, totals } from '@/engine/totals';
import { download } from '@/ui/records/download';
import { month, state } from '@/ui/state/store';
import { $ } from '@/ui/utils/dom';
import { money, monthName } from '@/ui/utils/format';

export function downloadSummary(){let t=totals(effective(state,month)),r=actuals(state,month);download('monthly-review-'+month+'.txt',`${state.name}\n${monthName(month)}\nStatus: ${r.complete?'Reviewed together':'Still open'}\nStatements shared: ${state.sent[month]?'Yes':'Not yet'}\nHousehold plan: ${money(t.spending,true)}\nRecorded household spending: ${money(r.spending,true)}\nRecord count: ${r.rows.length}\n\nNext month: ${$('#takeaway')?.value||'Not noted yet'}\n\nTransfers, investing, tax and work costs are separate from household spending.`)}

/* Screen: Appendix, monthly review, documents, calculation notes, records and planning tools (one tab each). */

import { CLIENT } from '@/plan/seed';
import { head } from '@/ui/layout/pageHeader';
import { calculations } from '@/ui/sections/calculations';
import { docsView } from '@/ui/sections/documents';
import { recordsView } from '@/ui/sections/records';
import { review } from '@/ui/sections/review';
import { toolsView } from '@/ui/sections/tools';
import { appendix, setAppendix } from '@/ui/state/store';

export function appendixView(){const tabs=[...(CLIENT?[['review','Monthly review']]:[]),['docs','Documents'],['calculations','Calculation notes'],['records','Records & exports'],['tools','Planning tools']];if(!tabs.some(x=>x[0]===appendix))setAppendix(tabs[0][0]);return head('','Appendix',CLIENT?'The month-end review, your documents, and the workings behind the plan.':'Your documents, and the workings behind the plan.','',true)+`<div class="tabs">${tabs.map(([id,l])=>`<button data-tab="${id}" class="${appendix===id?'selected':''}">${l}</button>`).join('')}</div>`+({review:review,docs:docsView,calculations:calculations,records:recordsView,tools:toolsView}[appendix])()}

/* Cashflow → "Fill this in from your statements": the prompt to paste into an AI assistant, and copying it. */

import { state } from '@/ui/state/store';
import { $, toast } from '@/ui/utils/dom';

export function spendPrompt(){const m=state.budget.filter(b=>!b.annual).map(b=>b.name),y=state.budget.filter(b=>b.annual).map(b=>b.name),shape=JSON.stringify({sort_money_spending:1,months_covered:3,monthly_average:Object.fromEntries(state.budget.map(b=>[b.name,0]))});
 return`I want to understand my household spending. I am attaching my bank and credit-card statements for the last three months or more.

Please do the following.

1. Read every transaction. Leave out transfers between my own accounts, credit-card bill payments, investments (SIPs, mutual funds, shares, FDs, PPF, NPS), income tax, and any money I received.

2. Put each remaining expense into exactly one of these categories.
Paid through the month: ${m.join('; ')}.
Paid a few times a year: ${y.join('; ')}.

3. For each category give the average per month in rupees: the total over the period divided by the number of months. For the "few times a year" categories, estimate the yearly total and divide by 12.

4. If something does not fit anywhere, put it under Miscellaneous and tell me what you put there.

First show me a short table so I can check it. Then give me a downloadable file named sort-money-spending.json in exactly this shape, with every category present, 0 where there is nothing, and plain numbers only:

${shape}`}
export async function copyPrompt(){let el=$('#prompt');try{await navigator.clipboard.writeText(el.value);toast('Prompt copied.')}catch(e){el.focus();el.select();toast('Select all of the text and copy it.')}}

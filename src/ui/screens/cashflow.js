/* Screen 1: Cashflow, what comes in, what goes out, and where each rupee is sent. */

import { effective, totals } from '@/engine/totals';
import { CLIENT } from '@/plan/seed';
import { head } from '@/ui/layout/pageHeader';
import { btn, note } from '@/ui/parts/basics';
import { bare, fold } from '@/ui/parts/folds';
import { accountSystem } from '@/ui/sections/accounts';
import { budgetList } from '@/ui/sections/budgetList';
import { flowChart, monthlySplit, monthSteps, yearlySplit } from '@/ui/sections/moneyFlow';
import { detailsList } from '@/ui/sections/details';
import { spendPrompt } from '@/ui/sections/spendPrompt';
import { cashTab, month, state } from '@/ui/state/store';
import { esc } from '@/ui/utils/dom';
import { money, monthName, sign } from '@/ui/utils/format';
import { moneyFlow } from '@/engine/flow';

export function cashView(){const s=state,t=totals(s),te=totals(effective(state,month)),mon=s.budget.filter(b=>!b.annual).length,yr=s.budget.filter(b=>b.annual).length;
 const fill=fold('fill','Fill this in from your statements','use your own Claude to add up three months of spending','',`<ol class="filllist"><li>Copy the prompt below.</li><li>Open your own Claude, or another AI assistant you trust. Paste the prompt and attach three or more months of bank and card statements.</li><li>Save the file it gives you, then add it here.</li></ol><textarea id="prompt" readonly rows="6" aria-label="Prompt to copy">${esc(spendPrompt())}</textarea><div class="inlineactions">${btn('Copy the prompt','copy-prompt',false,true)}${btn('Add the file','spend-import',true,true)}</div>${note('Your statements stay with you. Only the totals file comes here, and it is kept on this device. Once the amounts are in, choose Essential, Required or Additional for each row.')}`);
 return head('','Cashflow','What comes in, what goes out, and where each rupee is sent. Change any lilac box and everything else follows.')+
 `<div class="planstats five cashstats"><div class="c-salary"><span>Income, after tax</span><b>${money(t.available,true)} <small>/ month</small></b></div><div class="c-basic"><span>Monthly spending</span><b>${money(t.monthly,true)}</b></div><div class="c-yearly"><span>Pots</span><b>${money(t.yearly,true)} <small>/ month</small></b></div><div class="c-invest"><span>Investing</span><b>${money(s.invest,true)} <small>/ month</small></b></div><div class="c-left"><span>Left over</span><b class="${sign(t.buffer)}">${money(t.buffer,true)} <small>/ month</small></b></div></div>`+
 ctabs()+`<div class="ctabpanel" role="tabpanel" aria-label="${cashTab==='flow'?'Money flow':'Spending plan'}">`+
 (cashTab==='flow'?flowTab(te):
 (t.gross>0&&t.buffer<0?`<div class="notice bad"><div><strong>The plan is ${money(-t.buffer)} a month ahead of income.</strong>${CLIENT?'That’s something we can rebalance together, by trimming the plan or refreshing the income figures, before any transfers are made.':'Trim a few rows below, or refresh the income figures, before making transfers.'}</div></div>`:'')+
 (s.imported?`<div class="notice"><div><strong>Amounts filled in from your file.</strong>Now go down each row and choose Essential, Required or Additional. Change any amount that doesn’t look right.</div></div>`:'')+
 fold('cdetails','Personal details','who the plan is for, income, tax and assumptions',money(t.gross,true)+'<small> / month before tax</small>',detailsList())+
 (CLIENT?'':fill)+
 fold('monthly','Monthly spending',mon+' items · paid from the Basic spends account',`${money(t.monthly,true)}<small> / month</small>`,budgetList('monthly'))+
 fold('yearly','Pots',yr+' pots · set aside each month in the Yearly spends account',`${money(t.yearly,true)}<small> / month</small>`,budgetList('yearly'))+
 fold('how','How this works','routing, “today” and next year’s amounts','',`${note('Income lands in Salary, and monthly investing is paid straight from Salary; Goals & investing gives it a destination. Two transfers go out each month: the monthly spending to the Basic spends account (account 1), and the pots to the Yearly spends account (account 2). Tax and work costs stay in Salary.')}${note('From account 2, three liquid mutual funds (travel, shopping, and gadgets & home upkeep) are paid by SIP each month and redeemed back into account 2 when a bill is due; the other pots simply stay in account 2. The Money flow tab shows all of it as a chart.')}${CLIENT?note('“Today” is the spending pattern in the source workbook that we started from. It is a reference point, not a record of actual spending. “Plan” is the amount going forward, and it’s always yours to change.'):note('“Today” is what you spend now. “Plan” is the amount going forward.')}${note('Next year’s amounts grow with your spending-rise assumption: plan × (1 + '+s.inflation+'%). Moving money into a pot is a transfer, not spending; the spending is counted when the bill is paid.')}`)+
 (CLIENT?`<div class="foldfoot" style="margin-top:12px"><span>At month end, compare the plan with what was actually spent.</span>${btn('Open monthly review','review',true,true)}</div>`:'')+(CLIENT?fill:''))+`</div>`;
}

/* The two sections of Cashflow, as two large tabs joined to the panel below them. */
function ctabs(){const t=(id,n,title,sub)=>`<button data-ctab="${id}" role="tab" aria-selected="${(cashTab==='flow')===(id==='flow')}" class="ctab ${(cashTab==='flow')===(id==='flow')?'selected':''}"><span class="ctab-n">${n}</span><span><b>${title}</b><small>${sub}</small></span></button>`;
 return `<div class="cashtabs" role="tablist" aria-label="Cashflow sections">${t('plan','1','Spending plan','What is spent: the monthly list and the yearly pots')}${t('flow','2','Money flow','Where each rupee goes: accounts, liquid funds and SIPs')}</div>`}

/* The Money flow tab: the flow chart, how account 2 is divided, the month's order of things, and the transfers. */
function flowTab(te){const e=effective(state,month),f=moneyFlow(e);
 return `<section class="panel mf-panel"><div class="mf-head"><div><p class="eyebrow">${monthName(month)}</p><h2>Where each rupee goes</h2><p class="sub">Income lands in <b class="t-salary">Salary</b>. From there it moves to <b class="t-basic">account 1</b> for everyday spending, to <b class="t-yearly">account 2</b> for the pots, and into <b class="t-invest">monthly investing</b>. Account 2 then feeds three liquid funds.</p></div></div>${flowChart(e)}</section>`+
 fold('mfpay','Who pays the monthly list','account 1, or Salary for own spends',`<span class="t-basic">${money(te.toBasic,true)}</span><small> / month to account 1</small>`,monthlySplit(e))+
 fold('mfsplit','How account 2 is divided',`three liquid funds, and what stays in the account`,`<span class="t-yearly">${money(f.toFunds,true)}</span><small> / month into liquid funds</small>`,yearlySplit(e))+
 fold('mfsteps','The month, step by step','what happens, in order, with tick boxes for your record','',monthSteps(e)+note('The tick boxes are your own record. They don’t move any money.'))+
 fold('transfers','This month’s transfers',monthName(month)+' · three accounts, one routine',`${money(te.toBasic+te.toYearly,true)}<small> to move</small>`,bare(accountSystem(te)));
}

/* Lists shared across the plan: asset types, what savings are for, risk profiles, asset-mix parts, fund types,
   document groups, next-step lines, and the accounts and money flows a spending record can have. */

export const KINDS=['Bank account','Fixed deposit','Mutual funds','Shares','EPF / PPF / NPS','Gold','Property','Deposit paid','Other'],PURPOSES=['Not assigned yet','Emergency','Retirement','Goals','Everyday'],RISKS=['Not completed yet','Conservative','Moderately conservative','Moderate','Moderately aggressive','Aggressive'];
export const LOCKED=['Property','Deposit paid'],MIXKEYS=[['equity','Equity'],['debt','Debt'],['gold','Gold'],['cash','Cash']],MIXCOL=['#8629ec','#b98af5','#ddc9fa','#cfc6da'],FUNDKINDS=['Equity','Debt','Gold','Cash / liquid','Other'],DOCP=[['Identity & KYC','PAN, Aadhaar, passports'],['Income & tax','salary slips, Form 16, tax returns'],['Bank & investments','statements, folios, demat and PF details'],['Insurance policies','term, health and other policies'],['Loans & property','sanction letters, agreements, deeds'],['Will & nominees','will, nominations, who to call'],['Other','anything else worth keeping']];
export const NEXT=[['spending','Spending'],['emergency','Emergency money'],['term','Term cover'],['health','Health cover'],['debt','Loans'],['goals','Goals'],['retirement','Retirement'],['risk','Risk profile']];
export const accounts=['Salary account','Basic spends account','Yearly spends account','Spend-it account','Invest-it account','Yearly bucket (arbitrage fund)','Source summary','Income & bills','Everyday','Yearly pots','Credit card','Investment account','Cash','Other'];
export const flows=['Income','Expense','Refund','Work cost','Tax','Investment','Withdrawal','Loan payment','Deposit paid','Deposit refund','Transfer','Pot transfer'];

/* The three liquid mutual funds the Yearly spends account pays into (SIP by auto-debit, redeemed back into the same
   account when a bill is due). Each pot is kept in one of them, or stays in the account (''). A saved plan from before
   these funds existed takes the starting choice below, matched by the pot's name. */
export const LIQUID=['Travel','Shopping','Gadgets & home upkeep'];
export const LIQUID_START={'Holidays & travel':'Travel','Clothes & shopping':'Shopping','Gadgets & upgrades':'Gadgets & home upkeep','Home upkeep':'Gadgets & home upkeep'};

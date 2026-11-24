/* Cashflow → Personal details: who the plan is for, income, tax and assumptions. */

import { TOOLS } from '@/config/settings';
import { currentAge } from '@/engine/helpers';
import { totals } from '@/engine/totals';
import { CLIENT } from '@/plan/seed';
import { link } from '@/ui/parts/basics';
import { kv, mIn, tIn } from '@/ui/parts/rows';
import { state } from '@/ui/state/store';
import { money } from '@/ui/utils/format';

export function detailsList(){const s=state,t=totals(s),F=[['name','Household name','text'],['dob','Date of birth','date'],['salary','Main income / month, before tax','m'],['spouse','Spouse income / month','m'],['freelance','Freelance income / month','m'],['other','Other income / month','m'],['tax','Income tax for the year','m'],['tds','Tax withheld each month','m'],['work','Work costs / month','m'],['invest','Monthly investing','m'],['step','Raise investing every year %','n'],['incomeGrowth','Income rise every year %','n'],['inflation','Spending rise every year %','n'],['retire','Age you stop working','n'],['end','Plan through age','n'],['pre','Return while working %','n'],['post','Return after retiring %','n']];
 return kv(F.map(([k,l,ty])=>[l,ty==='m'?mIn(`data-detail="${k}"`,s[k],l):ty==='n'?mIn(`data-detail="${k}"`,s[k],l):tIn(`data-detail="${k}"`,s[k],l,'',ty)]))+`<div class="foldfoot"><span>Age ${currentAge(s)}. Income before tax ${money(t.gross)} a month; ${money(t.tax)} a month goes to the tax reserve after tax already withheld.${CLIENT?' Changes here don’t update the source workbook.':''}</span>${link(TOOLS+'#income-tax','Income-tax calculator')}</div>`}

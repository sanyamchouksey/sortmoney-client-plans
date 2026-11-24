/* Emergency money, term cover and health cover: the amounts needed, and how a health policy keeps up with costs. */

import { totals } from '@/engine/totals';

export function protection(s){let t=totals(s),family=Math.max(0,t.required-s.survivor),r=s.lifeReturn/100,g=s.inflation/100,pv=0;for(let i=0;i<s.lifeYears;i++)pv+=family*12*(1+g)**i/(1+r)**i;let term=Math.ceil(Math.max(0,pv+s.lifeDebts+s.lifeGoals-s.lifeAssets)/1e6)*1e6;let health=s.healthClaim===null?null:s.healthClaim*s.healthClaims*(1+s.healthInflation/100)**s.healthYears;let healthGap=health===null||s.healthBase===null||s.healthLayer===null||s.healthDeductible===null?null:Math.max(0,health-Math.min(health,s.healthBase)-Math.min(s.healthLayer,Math.max(0,health-s.healthDeductible)));let hp=healthProjection(s).selected;if(hp){health=hp.total;healthGap=hp.annualGap}return{emergency:t.required*s.emergencyMonths,term,health,healthGap}}
// Growth is a percentage of the original base cover, never compound interest.
export function healthProjection(s){
  if(s.healthBase===null)return {rows:[],selected:null};
  const base=s.healthBase,cap=s.healthBonusCap===null?Infinity:base*s.healthBonusCap;
  let bonus=Math.min(cap,s.healthBonusExisting||0),stressBonus=bonus;
  const gap=(cost,primary)=>{
    if(cost===null||s.healthLayer===null||(s.healthLayer>0&&s.healthDeductible===null))return null;
    const paid=Math.min(cost,primary),topup=Math.min(s.healthLayer,Math.max(0,cost-Math.max(paid,s.healthDeductible||0)));
    return Math.max(0,cost-paid-topup);
  };
  let rows=[];
  for(let year=0;year<=Math.max(30,s.healthYears);year++){
    if(year){
      const annual=base*s.healthBonusRate/100;
      let add=s.healthBonusMode==='None'?0:s.healthBonusMode==='Unused base'?base:annual;
      bonus=Math.min(cap,bonus+add);
      // Stress = a claim each preceding year; only model the specified bonus rule.
      let stressAdd=s.healthBonusMode==='Every renewal'?annual:s.healthBonusMode==='Unused base'?Math.max(0,base-s.healthAnnualBaseUsed):0;
      stressBonus=Math.min(cap,Math.max(0,stressBonus-(s.healthBonusMode==='Every renewal'?0:base*s.healthClaimBonusCut/100))+stressAdd);
    }
    let primary=base+s.healthDayOneExtra+bonus,stressPrimary=base+s.healthDayOneExtra+stressBonus;
    let single=s.healthClaim===null?null:s.healthClaim*(1+s.healthInflation/100)**year,total=single===null?null:single*s.healthClaims;
    let singleLimit=base+s.healthDayOneExtra+(s.healthBonusSingle==='Yes'?bonus:0);
    let stressSingleLimit=base+s.healthDayOneExtra+(s.healthBonusSingle==='Yes'?stressBonus:0);
    rows.push({year,bonus,stressBonus,primary,stressPrimary,single,total,singleLimit,singleGap:gap(single,singleLimit),annualGap:gap(total,primary),stressSingleGap:gap(single,stressSingleLimit),stressAnnualGap:gap(total,stressPrimary)});
  }
  return {rows,selected:rows[s.healthYears]};
}

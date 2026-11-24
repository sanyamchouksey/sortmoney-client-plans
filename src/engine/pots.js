/* The yearly pots: how much each needs this year, what has gone in and out, and the pace needed by its due month. */

export function yearlyPots(s,month){
  const index=m=>(+m.slice(0,4))*12+(+m.slice(5,7)),start=s.start;
  const year=Math.max(0,Math.floor((index(month)-index(start))/12)),factor=(1+s.inflation/100)**year;
  return s.budget.filter(b=>b.annual).map(b=>{
    let settings=s.pots?.[b.name]||{opening:null,due:''};
    let rows=s.records.filter(r=>r.category===b.name&&r.date.slice(0,7)>=start&&r.date.slice(0,7)<=month);
    let added=rows.filter(r=>r.flow==='Pot transfer').reduce((n,r)=>n+r.amount,0),spent=rows.filter(r=>r.flow==='Expense'||r.flow==='Refund').reduce((n,r)=>n+r.amount*(r.flow==='Refund'?-1:1),0);
    let balance=settings.opening===null?null:settings.opening+added-spent,target=b.amount*factor*12;
    let months=settings.due?index(settings.due)-index(month)+1:null;
    return {...b,monthly:b.amount*factor,target,opening:settings.opening,due:settings.due,balance,added,spent,months,needed:balance===null||months===null?null:Math.max(0,target-balance)/Math.max(1,months)};
  });
}

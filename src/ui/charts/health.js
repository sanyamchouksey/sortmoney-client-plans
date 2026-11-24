/* Chart: health cover with bonuses against the cost of a hospital claim. */

import { state } from '@/ui/state/store';
import { money } from '@/ui/utils/format';

export function healthChart(rows){
 const W=760,H=250,L=60,R=20,T=20,B=40,last=Math.max(20,state.healthYears),data=rows.filter(x=>x.year<=last),max=Math.max(1,...data.flatMap(x=>[x.primary,x.single||0,x.stressPrimary]))*1.1,x=n=>L+n/last*(W-L-R),y=n=>H-B-n/max*(H-T-B),path=k=>data.map((r,i)=>(i?'L':'M')+x(r.year).toFixed(1)+','+y(r[k]).toFixed(1)).join(' ');
 return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Cover with bonuses, claim-stress cover and inflated cost of one hospital claim over ${last} renewals">${[0,.25,.5,.75,1].map(q=>`<line x1="${L}" x2="${W-R}" y1="${y(q*max)}" y2="${y(q*max)}" stroke="#e7e0ed"/><text x="${L-8}" y="${y(q*max)+4}" text-anchor="end">${money(q*max).replace('₹','')}</text>`).join('')}<path d="${path('primary')}" stroke="#8629ec" stroke-width="3" fill="none"/>${state.healthClaim!==null?`<path d="${path('single')}" stroke="#00a9c5" stroke-width="2.5" fill="none"/>`:''}<path d="${path('stressPrimary')}" stroke="#e78b00" stroke-width="2" stroke-dasharray="6 5" fill="none"/>${[0,5,10,15,20,30,40,50].filter(n=>n<=last).map(n=>`<text x="${x(n)}" y="${H-15}" text-anchor="middle">${n}</text>`).join('')}<text x="${W-R}" y="${H}" text-anchor="end">Future annual renewals</text></svg>`;
}

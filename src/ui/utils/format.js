/* Number and date formatting: rupees (lakh/crore), month names, percentages, and reading amounts typed as 15L or 1.2cr. */

export const money=(n,full=false)=>n===null||n===undefined?'To confirm':(n<0?'−':'')+'₹'+(full?Math.round(Math.abs(n)).toLocaleString('en-IN'):Math.abs(n)>=1e7?(Math.abs(n)/1e7).toFixed(2)+' cr':Math.abs(n)>=1e5?(Math.abs(n)/1e5).toFixed(2)+' L':Math.round(Math.abs(n)).toLocaleString('en-IN'));
export const monthName=m=>new Date(m+'-02').toLocaleDateString('en-IN',{month:'long',year:'numeric'}),monthShort=m=>new Date(m+'-02').toLocaleDateString('en-IN',{month:'long'});
export const pct=(a,b)=>b?Math.round(a/b*100)+'%':'—';
export const sign=v=>v<0?'negative':v>0?'positive':'';
export function amt(v){if(v===null||v===undefined)return NaN;if(typeof v==='number')return v;let t=String(v).trim().toLowerCase().replace(/[₹,\s%]/g,'').replace(/rs\.?/,'');if(t==='')return NaN;let m=t.match(/^(\d*\.?\d+)(k|thousand|l|lac|lacs|lakh|lakhs|cr|crore|crores)?$/);if(!m)return NaN;let n=parseFloat(m[1]),u=m[2]||'';return n*(u==='k'||u==='thousand'?1e3:u.startsWith('l')?1e5:u.startsWith('c')?1e7:1)}
export function fmtIn(n){if(typeof n==='string')return n;return n===null||n===undefined||n===''||!Number.isFinite(+n)?'':Math.abs(n)>=1000?Math.round(n).toLocaleString('en-IN'):String(Math.round(n*100)/100)}

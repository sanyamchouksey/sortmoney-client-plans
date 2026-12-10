/* Projections → Retirement: sliders, the projection, spending covered, and the monthly investing needed. */
import { hasRange } from '@/engine/helpers';

import { retMonthly, retNeed } from '@/engine/goals';
import { currentAge, stepOf } from '@/engine/helpers';
import { projection } from '@/engine/projection';
import { coverChart } from '@/ui/charts/cover';
import { chart } from '@/ui/charts/retirement';
import { btn, note } from '@/ui/parts/basics';
import { scenario, state } from '@/ui/state/store';
import { fmtIn, money } from '@/ui/utils/format';

/* The switch for the yearly raise in monthly investing. Off unless chosen; the % itself is under More assumptions. */
export const stepToggle=(s,short)=>`<label class="steptoggle"><input type="checkbox" data-steptoggle ${s.stepOn?'checked':''}><span class="st-track"></span><span>${short?(s.step||0)+'% a year':'Raise SIPs '+(s.step||0)+'% every year'}</span></label>`;
const raiseText=s=>stepOf(s)?'Investing rises '+stepOf(s)+'% each year.':'Investing stays the same each year (the yearly raise is off).';
/* The low and high ends of the retirement funds' return ranges, when typed in on Suggested funds. */
export const withBand=(s,p)=>{if(hasRange(s.retFunds))p.band={lo:projection({...s,retCase:'lo'}).rows,hi:projection({...s,retCase:'hi'}).rows};return p};
/* A what-if box: typed figures change only the scenario until "Save as my plan". */
export const whatBox=(id,label,val,unit)=>`<div class="wbox"><label for="w-${id}">${label}</label><span class="wbox-in"><input id="w-${id}" data-scen="${id}" inputmode="decimal" autocomplete="off" value="${unit==='money'?fmtIn(val):val}">${unit==='%'?'<i>%</i>':''}</span></div>`;
export function retireBody(){let s=scenario||state,p=withBand(s,projection(s)),rm=Math.max(0,retMonthly(s)),need=retNeed(s,p),ok=p.atRetirement>=p.target;
 const bar=scenario?`<div class="scenariobar"><span>Trying a what-if. Your saved plan is unchanged.</span><div class="inlineactions">${btn('Reset','scenario-reset')}${btn('Save as my plan','scenario-save',false)}</div></div>`:'';
 const boxes=`<div class="wboxes">${whatBox('retire','Age you stop working',s.retire,'')}${whatBox('retInvest','Monthly SIP for retirement',rm,'money')}${whatBox('spend','Spending kept after retirement',s.spend,'%')}<div class="wbox"><label for="scope">Retirement lifestyle</label><select id="scope" aria-label="Retirement lifestyle">${['Essential','Essential + Required','All spending'].map(o=>`<option ${s.scope===o?'selected':''}>${o}</option>`).join('')}</select></div></div><div class="steprow">${stepToggle(s)}</div>`;
 const figs=[['Grows to by '+s.retire,money(p.atRetirement),ok?'positive':'negative'],['Needed at '+s.retire,money(p.target),''],['SIP needed today',need===null?'Above income':money(need),need===null||need>rm+1?'negative':'positive'],[p.firstGap?'Runs short from':'Left at '+s.end,p.firstGap?p.firstGap.year+', age '+p.firstGap.age:money(p.rows.at(-1).actual),p.firstGap?'negative':'positive']];
 return `${bar}<section class="panel">${boxes}</section><div class="futuremetrics four">${figs.map(([l,v,c])=>`<div><span class="note">${l}</span><strong class="${c}">${v}</strong></div>`).join('')}</div>${p.shortFrom?`<p class="note negative" style="margin:2px 0 10px">From ${p.shortFrom}, the SIP is more than the income left after spending.</p>`:''}<div class="chartgrid"><section class="panel"><h3>Investments against the goal</h3>${chart(p)}</section><section class="panel"><h3>Retirement spending covered</h3>${coverChart(p,s)}</section></div><div class="foldfoot"><span></span>${btn('Year-by-year numbers','calculations',true,true)}</div>`}
export function reqLine(s,p){if(!(p.target>0))return'';const need=retNeed(s,p),rm=Math.max(0,retMonthly(s));if(need===null)return`<div class="reqline"><span class="note">Monthly investing for retirement needed today</span><b class="negative">More than income allows</b><span class="note">Even investing everything left after spending and goals, ${stepOf(s)?'raised '+stepOf(s)+'% a year, ':''}falls short of the goal at ${s.retire}.</span></div>`;const d=need-rm;return`<div class="reqline"><span class="note">Monthly investing for retirement needed today</span><b class="${d>0?'negative':'positive'}">${money(need)}</b><span class="note">${money(Math.abs(d))} ${d>0?'more':'less'} than the ${money(rm)} a month going to retirement now, rising ${s.step}% every year.</span></div>`}

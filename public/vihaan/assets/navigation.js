const $ = id => document.getElementById(id);
const page = document.body.dataset.view;
const planIds = Object.keys(DATA.plans);
const storeKey = 'sortmoney.vihaan.allocations.v2';
const query = new URLSearchParams(location.search);
const onDisk = location.protocol === 'file:';
function valid(values) {
  return Array.isArray(values) && values.length === assets.length &&
    values.every(n => Number.isFinite(n) && n >= 0 && n <= 100 && Math.abs(n * 10 - Math.round(n * 10)) < 1e-7) &&
    Math.abs(sum(values) - 100) < 1e-7;
}
let saved = {};
try { saved = JSON.parse(localStorage.getItem(storeKey)) || {}; } catch {}
// file:// pages can have separate storage areas. Carry validated mixes on local navigation.
const weights = {};
for (const id of planIds) {
  const linkMix = onDisk && query.has(id) ? query.get(id).split(',').map(Number) : null;
  weights[id] = (valid(linkMix) ? linkMix : valid(saved[id]) ? saved[id] : DATA.plans[id].weights).slice();
}
let current = [query.get('plan'), saved.selected, 'B'].find(id => planIds.includes(id));
const nifty = model(benchmark, true);
const changed = id => weights[id].some((w, i) => w !== DATA.plans[id].weights[i]);
const fmt = n => Number(n.toFixed(1)).toString();
const percent = (n, digits = 1) => (100 * n).toFixed(digits) + '%';
const money = n => n >= 100 ? '₹' + (n / 100).toFixed(2) + ' cr' : '₹' + n.toFixed(1) + ' L';
const rupees = n => '₹' + Math.round(n).toLocaleString('en-IN');
const swatch = color => '<i class="swatch" style="--sw:' + color + '"></i>';
const desc = ['Large caps and fixed income','Mid caps, flexi caps and US equity','More small caps and Bitcoin'];
const linkPaths = {choose:'', customize:'customize/', appendix:'appendix/'};
function address(key, selected = current) {
  const base = (page === 'choose' ? './' : '../') + linkPaths[key] + (onDisk ? 'index.html' : '');
  const url = new URL(base, location.href);
  url.searchParams.set('plan', selected);
  if (onDisk) for (const id of planIds) url.searchParams.set(id, weights[id].join(','));
  return url.href;
}
function syncLinks() {
  for (const link of document.querySelectorAll('a[data-page]')) link.href = address(link.dataset.page, link.dataset.plan || current);
}
function persist() {
  try { localStorage.setItem(storeKey, JSON.stringify({...weights, selected:current})); } catch {}
  syncLinks();
  // Keep refresh and browser history consistent with this page's edit.
  try { history.replaceState(null, '', address(page)); } catch {}
}
function table(headings, rows, label) {
  return '<div class="scroll"><table aria-label="' + label + '"><thead><tr>' +
    headings.map(h => '<th scope="col">' + h + '</th>').join('') + '</tr></thead><tbody>' +
    rows.map(row => '<tr><th scope="row">' + row[0] + '</th>' + row.slice(1).map(c => '<td>' + c + '</td>').join('') + '</tr>').join('') + '</tbody></table></div>';
}
function bar(w) {
  return '<div class="bar" aria-hidden="true">' + w.map((n,i) => '<i style="width:'+n+'%;background:'+assets[i].color+'"></i>').join('') + '</div>';
}
function metrics(results, names) {
  const rows = [
    ['Planning assumption / year', m => percent(m.rate)],
    
    ['Historical return / year', m => percent(m.historic)],
    ['Weakest 10-year return', m => percent(m.worst) + '<small>' + m.start + '–' + (m.start + 9) + ' · annualized</small>'],
    ['Worst calendar year', m => percent(m.worstYear) + '<small>' + m.worstYearDate + '</small>'],
    ['Historical volatility / year', m => percent(m.realizedVol)],
    ['Sharpe · historical', m => m.historicalSharpe?.toFixed(2) ?? '—'],
    ['Sortino · historical', m => m.sortino?.toFixed(2) ?? '—'],
    ['Annual fund cost', m => percent(m.fee,2)]
  ];
  return table(['Measure', ...names], rows.map(([label, calc]) => [label, ...results.map(calc)]), 'Returns and risk ratios') +
    '<p class="note">Debt and Bitcoin history use fixed return assumptions. Historical downside can be understated.</p>';
}

function choose() {
  const results = planIds.map(id => model(weights[id]));
  $('cards').innerHTML = planIds.map((id,index) => {
    const m = results[index], w = weights[id];
    return '<article class="plan-card p'+id+'"><div class="card-top"><b>Plan '+id+'</b><span>'+ (changed(id) ? 'Customized' : 'Starting mix') +'</span></div>'+
      '<h2>'+DATA.plans[id].name+'</h2><p>'+(changed(id) ? 'Edited allocation' : desc[index])+'</p>'+bar(w)+
      '<dl><div><dt>Equity share</dt><dd>'+fmt(sum(w.slice(0,5)))+'%</dd></div><div><dt>Historical return</dt><dd>'+percent(m.historic)+'</dd></div></dl>'+
      '<a class="action" data-page="customize" data-plan="'+id+'" href="'+address('customize',id)+'">Customize Plan '+id+' <span aria-hidden="true">→</span></a></article>';
  }).join('');
  $('matrix').innerHTML = table(['Asset class', ...planIds.map(k=>'Plan '+k)],assets.map((a,i)=>[swatch(a.color)+a.name,...planIds.map(k=>fmt(weights[k][i])+'%')]).concat([['Total','100%','100%','100%']]),'Allocation by plan');
  $('comparison').innerHTML = metrics([...results,nifty], [...planIds.map(k=>'Plan '+k),'Nifty 50']);
}

function legend(labels, colors) {
  return '<div class="legend">'+labels.map((label,i)=>'<span>'+swatch(colors[i])+label+'</span>').join('')+'</div>';
}
const palette = ['#8629ec','#faa31a','#90889e','#e05488','#73cfdf'];
const groups = ['Equity','Gold','Fixed income','Bitcoin','Spending reserve'];
function chart(body, caption) {
  return '<div class="plot"><svg role="img" aria-label="'+caption+'" viewBox="0 0 640 216">'+body+'</svg></div>';
}
const line = (x,y,X,Y,cls) => '<line x1="'+x+'" x2="'+X+'" y1="'+y+'" y2="'+Y+'" class="'+cls+'"/>';
const label = (x,y,s,anchor='middle') => '<text x="'+x+'" y="'+y+'" text-anchor="'+anchor+'">'+s+'</text>';
const xPlot = f => 48 + 568 * f;
function glide(m) {
  const mixes = m.projected.mixes;
  const baseY = 169, height = 145;
  let g = '';
  const stack = (row, end) => baseY - sum(row.slice(0,end)) * height / 100;
  for (let layer=0;layer<groups.length;layer++) {
    const top=[], bottom=[];
    mixes.forEach((row,i)=>{
      const x=xPlot(i/20);
      if(i) {
        top.push(x+','+stack(mixes[i-1],layer+1));
        bottom.push(x+','+stack(mixes[i-1],layer));
      }
      top.push(x+','+stack(row,layer+1));
      bottom.push(x+','+stack(row,layer));
    });
    g+='<polygon fill="'+palette[layer]+'" points="'+top.concat(bottom.reverse()).join(' ')+'"/>';
  }
  for (const value of [0,50,100]) {
    const y=baseY-value*height/100;
    g+=line(48,y,616,y,'guide-light')+label(43,y+4,value+'%','end');
  }
  for (const remaining of [20,15,10,5,3,1,0]) {
    const x=xPlot((20-remaining)/20);
    g+=line(x,24,x,169,'guide-dash')+label(x,189,remaining);
  }
  g+=label(332,212,'Years until age 21');
  return chart(g,'Target allocation by years remaining') + legend(groups,palette) +
    table(['Allocation','Now','Age 18','Age 21'],groups.map((name,i)=>[swatch(palette[i])+name,...[0,17,20].map(t=>fmt(mixes[t][i])+'%')]),'Glide path milestones') +
    '<p class="note">At ages 18–20, move 15% of the invested balance to the reserve each birthday. At 21, move 10%.</p>';
}
function lineChart(a,b,historical) {
  const time = i => historical ? (i===21?20.75:i)/20.75 : i/20;
  const max = Math.max(...a,...b);
  const base = 10**Math.floor(Math.log10(max / 3));
  const increment = Math.ceil(max/(3*base))*base;
  const ceiling=3*increment, y=v=>169-145*v/ceiling;
  let g='';
  for(let k=0;k<=3;k++) {
    const v=k*increment;
    g+=line(48,y(v),616,y(v),'guide')+label(43,y(v)+4,String(v),'end');
  }
  const ticks=historical?[[0,'Jan 06'],[5,'2010'],[10,'2015'],[15,'2020'],[21,'Sep 26']]:[[0,'Age 1'],[5,'6'],[10,'11'],[15,'16'],[20,'21']];
  for(const [i,txt] of ticks) g+=label(xPlot(time(i)),192,txt);
  const colors=['#8629ec','#977024'];
  [b,a].forEach((values,j)=>{
    g+='<polyline points="'+values.map((v,i)=>xPlot(time(i))+','+y(v)).join(' ')+'" stroke="'+colors[1-j]+'" stroke-width="3" fill="none" '+(!j?'stroke-dasharray="6 4"':'')+'/>';
  });
  return '<div class="chart-head"><div><small>Plan '+current+'</small><b>'+money(a.at(-1))+'</b></div><div><small>Nifty 50</small><b>'+money(b.at(-1))+'</b></div></div><div class="unit">Value · ₹ lakh</div>'+chart(g,historical?'Historical growth of one lakh':'Projected portfolio value by age')+legend(['Plan '+current,'Nifty 50'],colors);
}
function renderLive() {
  const result = model(weights[current]);
  $('live').innerHTML = metrics([result,nifty],['Plan '+current,'Nifty 50']);
  $('glide').innerHTML = glide(result);
  refreshSimulation();
  $('history').innerHTML = lineChart(result.wealth,nifty.wealth,true)+'<p class="note">After fund costs. 2026 ends on 30 September.</p>';
}
let draft = [], anchor = null;
function editRows() {
  draft = weights[current].slice();
  anchor = null;
  $('editor').innerHTML = '<div class="editbar">'+bar(draft)+'</div>'+assets.map((a,i)=>
    '<div class="asset-row"><label for="w'+i+'">'+swatch(a.color)+a.name+'</label>'+
    '<input type="range" data-range="'+i+'" min="0" max="100" step="0.1" aria-label="'+a.name+' slider" style="--accent:'+a.color+'" value="'+draft[i]+'">'+
    '<div class="number"><input id="w'+i+'" data-number="'+i+'" type="number" inputmode="decimal" min="0" max="100" step="0.1" value="'+draft[i]+'"><span>%</span></div></div>').join('');
  $('status').textContent='Total allocation · 100%';
  renderLive();
}
function updateDraft(event) {
  const input=event.target;
  if(!input.matches('input')) return;
  const index=Number(input.dataset.range ?? input.dataset.number), value=input.valueAsNumber;
  if ($('balance').checked && input.validity.valid && Number.isFinite(value)) {
    draft=balanceWeights(anchor || weights[current], index, value, DATA.plans[current].weights);
  } else { draft[index]=Number.isFinite(value) && input.validity.valid ? value : NaN; }
  draft.forEach((v,i)=>{
    const number=$('w'+i);
    const range=$('editor').querySelector('[data-range="'+i+'"]');
    if(input!==number) number.value=Number.isFinite(v)?v:'';
    if(input!==range && Number.isFinite(v)) range.value=v;
  });
  const ok=valid(draft);
  if (ok) {
    weights[current]=draft.slice();
    $('editor').querySelector('.editbar').innerHTML=bar(draft);
    $('status').textContent='Total allocation · 100%';
    persist();
    renderLive();
  } else {
    cancelSimulation();
    const total=sum(draft);
    $('status').textContent=Number.isFinite(total)?'Total '+fmt(total)+'% · Adjust to 100% to compare.':'Enter a percentage from 0 to 100, to one decimal place.';
    $('editor').querySelector('.editbar').innerHTML='';
    for(const id of ['live','glide','growth','history']) $(id).innerHTML='<p class="empty">Complete the 100% allocation to see results.</p>';
  }
}
function appendix() {
  const w=weights[current];
  const rules=[['Annual reset','yearly'],['Reset at 5-point drift','band'],['Buy and hold','hold'],['New money to underweights','inflows']];
  $('reb').innerHTML=table(['Rebalancing rule','₹1 L once','₹1 L annually'],rules.map(([name,rule])=>[name,money(rebalanceTest(w,rule,false).value),money(rebalanceTest(w,rule,true).value)]),'Rebalancing comparison')+
    '<p class="note">Plan '+current+' · Annual deposits each January, 2006–2025. Drift checked at year-end. Fund costs included.</p>';
  const band = rebalanceTest(w,'band',false);
  const hold = rebalanceTest(w,'hold',false);
  $('reb').insertAdjacentHTML('beforeend','<h3>Changing the start year</h3>'+table(['₹1 lakh once','Annual reset','5-point drift','Buy and hold'],
    [2006,2008,2010,2013].map(year=>[year,...['yearly','band','hold'].map(rule=>money(rebalanceTest(w,rule,false,year-2006).value))]),'Start-year sensitivity')+
    '<h3>Where buy and hold ends up</h3>'+table(['Asset class','Starting share','Sep 2026'],assets.flatMap((a,i)=>w[i]?[[swatch(a.color)+a.name,fmt(w[i])+'%',fmt(hold.endMix[i])+'%']]:[]),'Allocation drift')+
    '<p class="note">The 5-point rule triggered '+band.resets+' resets for the January 2006 lump sum.</p>');
  const fundRows=[];
  assets.forEach((a,i)=>{
    if(!w[i]) return;
    a.funds.forEach(([name])=>{
      const share=w[i]/a.funds.length;
      fundRows.push([name,swatch(a.color)+a.name,Number(share.toFixed(2))+'%',rupees(share*1000)]);
    });
  });
  $('funds').innerHTML=table(['Holding','Asset class','Weight','Per year'],fundRows,'Holdings for selected plan');
  $('inputs').innerHTML=table(['Asset class','Model return','Annual cost'],assets.map((a,i)=>[swatch(a.color)+a.name,percent(a.rate),percent(fees[i],2)]),'Model assumptions')+
    '<p class="note">Source: Vihaan workbook, September 2026. Equity and gold use historical median rolling 10-year rates. Fixed income and Bitcoin use assumed annual returns of 7% and 12% in both the model and backtest. Costs use equal weights within each asset class. Nifty uses Nifty 50 TRI less 0.19% annually.</p>';
}
if (page==='choose') choose();
else {
  $('plan').value=current;
  $('plan').addEventListener('change',e=>{
    current=e.target.value; persist();
    if(page==='customize') editRows(); else appendix();
  });
  if(page==='customize') {
    $('editor').addEventListener('focusin',()=>{anchor=valid(draft)?draft.slice():weights[current].slice();});
    $('editor').addEventListener('pointerdown',()=>{anchor=valid(draft)?draft.slice():weights[current].slice();});
    $('editor').addEventListener('input',updateDraft);
    $('reset').addEventListener('click',()=>{weights[current]=DATA.plans[current].weights.slice();persist();editRows();});
    $('balance').addEventListener('change',()=>{if($('balance').checked && !valid(draft)) editRows();});
    editRows();
  } else appendix();
}
syncLinks();

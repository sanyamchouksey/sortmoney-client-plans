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
let nifty = model(benchmark, true);
const changed = id => weights[id].some((w, i) => w !== DATA.plans[id].weights[i]);
const fmt = n => Number(n.toFixed(1)).toString();
const percent = (n, digits = 1) => { const t = (100 * n).toFixed(digits); return (Number(t) === 0 ? (0).toFixed(digits) : t.replace('-', '−')) + '%'; };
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
const basisWord = () => settings.basis === 'sip' ? 'SIP' : 'lump sum';
// Comparison tables. Every row is one line. Group rows split the measures; the best figure in each row is green and
// a loss is pink. Row: {label, values, show?, better: 'high' | 'low', when?: one date per column, sub?, key?} or {group}.
function compareTable(names, colors, rows, label) {
  const head = '<th scope="col">Measure</th>' + names.map((n, i) => '<th scope="col">' + swatch(colors[i]) + n + '</th>').join('');
  const body = rows.map(r => {
    if (r.group) return '<tr class="group"><th scope="rowgroup" colspan="' + (names.length + 1) + '">' + r.group + '</th></tr>';
    const v = r.values, show = r.show || (x => percent(x));
    const shared = r.when && r.when.every(w => w === r.when[0]);
    const nums = v.filter(Number.isFinite), top = r.better === 'high' ? Math.max(...nums) : Math.min(...nums);
    const mark = r.better && nums.length > 1 && nums.some(x => Math.abs(x - top) > 5e-5);
    const cells = v.map((x, i) => {
      const cls = [mark && Number.isFinite(x) && Math.abs(x - top) <= 5e-5 ? 'best' : '', Number.isFinite(x) && x < -5e-5 && !r.plain ? 'loss' : ''].filter(Boolean).join(' ');
      const when = r.when && !shared ? '<span class="when">' + r.when[i] + '</span>' : '';
      return '<td' + (cls ? ' class="' + cls + '"' : '') + '>' + when + (x === null || x === undefined ? '<span class="empty">—</span>' : show(x, i)) + '</td>';
    }).join('');
    const cls = [r.sub ? 'sub' : '', r.key ? 'key' : ''].filter(Boolean).join(' ');
    return '<tr' + (cls ? ' class="' + cls + '"' : '') + '><th scope="row">' + r.label + (shared ? '<span class="when">' + r.when[0] + '</span>' : '') + '</th>' + cells + '</tr>';
  }).join('');
  return '<div class="scroll"><table class="compare" aria-label="' + label + '"><thead><tr>' + head + '</tr></thead><tbody>' + body + '</tbody></table></div>';
}
const signed = x => (x > 5e-5 ? '+' : '') + percent(x);
const ratio = x => x.toFixed(2);
function metrics(results, names, colors) {
  const each = f => results.map(f);
  const plan = f => results.map(m => m.isBenchmark ? null : f(m));
  const rows = [
    {group: 'Expected return a year'},
    {label: 'Historic base of the mix', values: each(m => m.rate - m.active - m.gain + m.cost), sub: true, plain: true},
    ...(useActive() ? [{label: 'Extra from top 5 active funds', values: plan(m => m.active), show: signed, sub: true, plain: true}] : []),
    ...(settings.rebalance ? [{label: 'Yearly rebalancing', values: plan(m => m.gain), show: signed, sub: true, plain: true}] : []),
    {label: useActive() ? 'Fund costs (index funds, gold, debt)' : 'Fund costs', values: each(m => -m.cost), show: x => percent(x, 2), sub: true, plain: true},
    {label: 'Expected return', values: each(m => m.rate), better: 'high', key: true},
    {group: 'Historic 10-year returns a year (' + basisWord() + ', ' + results[0].ten.count + ' periods)'},
    {label: '25th percentile', values: each(m => m.ten.p25), better: 'high'},
    {label: 'Median', values: each(m => m.ten.median), better: 'high'},
    {label: 'Weakest', values: each(m => m.ten.worst.value), when: each(m => m.ten.label(m.ten.worst)), better: 'high'},
    {group: 'Downside'},
    {label: 'Weakest 5 years, a year', values: each(m => m.five.worst.value), when: each(m => m.five.label(m.five.worst)), better: 'high'},
    {label: 'Worst calendar year', values: each(m => m.worstYear), when: each(m => String(m.worstYearDate)), better: 'high'},
    {group: 'Risk'},
    {label: 'Volatility a year', values: each(m => m.realizedVol), better: 'low'},
    {label: 'Sharpe ratio', values: each(m => m.historicalSharpe), show: ratio, better: 'high'},
    {label: 'Sortino ratio', values: each(m => m.sortino), show: ratio, better: 'high'},
    {label: 'Fund cost a year', values: each(m => m.fee), show: x => percent(x, 2), better: 'low'}
  ];
  return compareTable(names, colors, rows, 'Returns and risk') +
    '<ul class="notes">' +
    '<li><b>Green</b> is the best figure in each row; <b class="loss">pink</b> is a loss.</li>' +
    '<li><b>Historic base</b>: each asset’s 25th-percentile rolling 10-year ' + basisWord() + ' return (three in four periods did better), weighted by the mix.' + '</li>' +
    (useActive() ? '<li><b>Extra from top 5 active funds</b>: how much the top 5 funds beat their benchmark over 10 years, after their costs (edit it in the appendix).</li>' : '<li><b>Index funds</b>: no extra return; each index fund’s cost is taken off.</li>') +
    (settings.rebalance ? '<li><b>Yearly rebalancing</b>: return with a January reset less the return without, ' + basisWord() + ', January 2006 to September 2026.</li>' : '') +
    '<li><b>Historic rows</b>: index data after fund costs, every 10-year period from a month-end since December 2005, ' + (settings.rebalance ? 'reset to the target mix each January' : 'no rebalancing') + '. Bitcoin is left out; debt earns 7%.</li>' +
    '<li><b>Risk</b>: from the 20 calendar years 2006 to 2025. Sharpe and Sortino use a 7% hurdle.</li></ul>';
}

// The three switches, shown under the page title on every page. A change is saved and the page redrawn.
function switches() {
  const opt = (v, label, cur) => '<option value="' + v + '"' + (String(cur) === v ? ' selected' : '') + '>' + label + '</option>';
  const bar = document.createElement('div');
  bar.className = 'switches';
  bar.innerHTML =
    '<label>Returns measured as<select data-setting="basis">' + opt('sip', 'SIP (monthly instalments)', settings.basis) + opt('lump', 'Lump sum (one-time)', settings.basis) + '</select></label>' +
    '<label>Equity funds<select data-setting="funds">' + opt('active', 'Top 5 active funds', settings.funds) + opt('index', 'Index funds (benchmark)', settings.funds) + '</select></label>' +
    '<label>Rebalancing<select data-setting="rebalance">' + opt('false', 'Off (holdings drift)', settings.rebalance) + opt('true', 'Yearly (reset each January)', settings.rebalance) + '</select></label>';
  document.querySelector('main header').after(bar);
  bar.addEventListener('change', e => {
    const key = e.target.dataset.setting;
    settings[key] = key === 'rebalance' ? e.target.value === 'true' : e.target.value;
    saveSettings();
    location.reload();
  });
}
switches();

function choose() {
  const results = planIds.map(id => model(weights[id]));
  $('cards').innerHTML = planIds.map((id,index) => {
    const m = results[index], w = weights[id];
    return '<article class="plan-card p'+id+'"><div class="card-top"><b>Plan '+id+'</b><span>'+ (changed(id) ? 'Customized' : 'Starting mix') +'</span></div>'+
      '<h2>'+DATA.plans[id].name+'</h2><p>'+(changed(id) ? 'Edited allocation' : desc[index])+'</p>'+bar(w)+
      '<dl><div><dt>Equity share</dt><dd>'+fmt(sum(w.slice(0,5)))+'%</dd></div><div><dt>Expected return</dt><dd>'+percent(m.rate)+'</dd></div><div><dt>Historic 10 years (25th pct)</dt><dd>'+percent(m.ten.p25)+'</dd></div></dl>'+
      '<a class="action" data-page="customize" data-plan="'+id+'" href="'+address('customize',id)+'">Customize Plan '+id+' <span aria-hidden="true">→</span></a></article>';
  }).join('');
  $('matrix').innerHTML = table(['Asset class', ...planIds.map(k=>'Plan '+k)],assets.map((a,i)=>[swatch(a.color)+a.name,...planIds.map(k=>fmt(weights[k][i])+'%')]).concat([['Total','100%','100%','100%']]),'Allocation by plan');
  $('comparison').innerHTML = metrics([...results,nifty], [...planIds.map(k=>'Plan '+k),'Nifty 50'], [...planIds.map(k=>scenarioStyles[k]),scenarioStyles.Nifty]);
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
  const colors=['#8629ec','#1b2a35'];
  [b,a].forEach((values,j)=>{
    g+='<polyline points="'+values.map((v,i)=>xPlot(time(i))+','+y(v)).join(' ')+'" stroke="'+colors[1-j]+'" stroke-width="3" fill="none" '+(!j?'stroke-dasharray="6 4"':'')+'/>';
  });
  return '<div class="chart-head"><div><small>Plan '+current+'</small><b>'+money(a.at(-1))+'</b></div><div><small>Nifty 50</small><b>'+money(b.at(-1))+'</b></div></div><div class="unit">Value in ₹ lakh</div>'+chart(g,historical?'Historical growth of one lakh':'Projected portfolio value by age')+legend(['Plan '+current,'Nifty 50'],colors);
}
function renderLive() {
  const result = model(weights[current]);
  $('live').innerHTML = metrics([result,nifty],['Plan '+current,'Nifty 50'],[scenarioStyles[current],scenarioStyles.Nifty]);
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
  $('status').textContent='Total allocation: 100%';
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
    $('status').textContent='Total allocation: 100%';
    persist();
    renderLive();
  } else {
    cancelSimulation();
    const total=sum(draft);
    $('status').textContent=Number.isFinite(total)?'Total '+fmt(total)+'%. Adjust to 100% to compare.':'Enter a percentage from 0 to 100, to one decimal place.';
    $('editor').querySelector('.editbar').innerHTML='';
    for(const id of ['live','glide','growth','history']) $(id).innerHTML='<p class="empty">Complete the 100% allocation to see results.</p>';
  }
}
function appendix() {
  const w=weights[current];
  const rules=[['Annual reset','yearly'],['Reset at 5-point drift','band'],['Buy and hold','hold'],['New money to underweights','inflows']];
  $('reb').innerHTML=table(['Rebalancing rule','₹1 L once','₹1 L annually'],rules.map(([name,rule])=>[name,money(rebalanceTest(w,rule,false).value),money(rebalanceTest(w,rule,true).value)]),'Rebalancing comparison')+
    '<p class="note">Plan '+current+'. Annual deposits each January, 2006–2025. Drift checked at year-end. Fund costs included.</p>';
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
  renderExpected();
}
// Appendix: how each expected return is built, with the active-fund extra editable (saved in this browser).
function renderExpected() {
  const pc = n => (100 * n).toFixed(2), B = bases(), active = useActive();
  const rows = assets.map((a, i) => {
    const b = B.assets[i];
    const source = a.base.assumption !== undefined ? a.base.note : a.base.index + ', ' + b.periods + ' periods, median ' + percent(b.median);
    const extra = !a.active ? '<span class="empty">—</span>' : active
      ? '<div class="number"><input data-extra="' + i + '" inputmode="decimal" aria-label="' + a.name + ' extra return from active funds, percent a year" value="' + pc(extras[i]) + '"><span>%</span></div>'
      : '<span class="empty">' + a.indexFund.name + '</span>';
    const cost = a.active ? (active ? 'in the extra' : percent(a.indexFund.fee, 2)) : percent(fees[i], 2);
    return [swatch(a.color) + a.name + '<small>' + source + '</small>', percent(b.rate, 2), extra, cost, percent(currentRates()[i] - costs()[i], 2)];
  });
  rows.push(['Nifty 50 (comparison)<small>' + DATA.benchmark.index + ', ' + B.nifty.periods + ' periods, median ' + percent(B.nifty.median) + '</small>', percent(B.nifty.rate, 2), '<span class="empty">—</span>', percent(DATA.benchmark.fee, 2), percent(B.nifty.rate - DATA.benchmark.fee, 2)]);
  const evidence = assets.filter(a => a.active).map(a => '<tr><th scope="row">' + a.active.category + '</th><td>+' + pc(a.active.extra) + '%</td><td>' + (a.active.medianAll >= 0 ? '+' : '−') + Math.abs(100 * a.active.medianAll).toFixed(2) + '%</td><td>' + a.active.beat + ' of ' + a.active.n + '</td><td style="text-align:left">' + a.active.benchmark + '</td><td style="text-align:left">' + a.indexFund.name + ', ' + percent(a.indexFund.fee, 2) + '<small>' + a.indexFund.source + '</small></td></tr>').join('');
  const any = assets[0].active;
  $('expected').innerHTML = table(['Asset class', 'Historic base (' + basisWord() + ')', active ? 'Extra from active funds' : 'Fund used', 'Fund cost', 'Expected / year'], rows, 'Expected returns by asset class') +
    '<div class="editfoot"><span>' + (active ? 'Edit an extra return to see every page with it. Saved in this browser.' : 'Index funds: the switch under the page title brings back the active-fund extras.') + '</span>' + (active ? '<button type="button" class="quiet" id="extras-reset">Use the scorecard figures</button>' : '') + '</div>' +
    '<h3>Where each part comes from</h3>' +
    '<p class="note"><b>Historic base</b>: the 25th percentile of the index’s rolling 10-year returns, before costs: three in four 10-year periods did better. ' +
    (settings.basis === 'sip' ? 'Measured as a SIP: one instalment at the start of each of the 120 months, valued at the end; the return is the yearly rate (XIRR) that grows those instalments to that value.' : 'Measured as a lump sum: one investment at the start, valued after 10 years.') +
    ' Every index uses the same window, December 2005 to September 2026 (130 periods): official NSE total-return data for the Indian indices; Nasdaq-100 with dividends and gold, both in rupees at the US Federal Reserve’s rate. That window was strong for US shares, so the Nasdaq-100 base is high. Fixed income and Bitcoin are assumptions.</p>' +
    '<p class="note"><b>Extra from active funds</b>: how much the top 5 funds by score beat their benchmark each year over the 10-year period ' + any.from.slice(0, 4) + '–' + any.to.slice(0, 4) + ', on Direct-plan NAVs, so after fund costs (sort.money fund scorecard, NAV data to ' + new Date(any.asOf).toLocaleDateString('en-GB', {day: 'numeric', month: 'short', year: 'numeric'}) + '). The top 5 are picked with today’s knowledge; the median of all ranked funds in each category is shown as a cautious alternative. With index funds, the extra is dropped and the index fund’s cost is taken off.</p>' +
    table(['Category', 'Top 5 vs benchmark', 'Median fund', 'Top 5 that beat it', 'Benchmark', 'Index fund used instead'], [], 'Active fund evidence').replace('<tbody></tbody>', '<tbody>' + evidence + '</tbody>') +
    '<p class="note"><b>Expected / year</b> is per asset. ' + (settings.rebalance ? 'With yearly rebalancing, the plan pages add the gain measured on the record: the plan’s return from January 2006 to September 2026 with a January reset, less the same without it (' + basisWord() + '). For a SIP it is negative.' : 'Rebalancing is off, so nothing is added for it.') + '</p>';
  $('expected').querySelectorAll('[data-extra]').forEach(input => input.addEventListener('change', () => {
    const v = Number(String(input.value).replace('%', '').trim()) / 100, i = Number(input.dataset.extra);
    if (!Number.isFinite(v) || v < -0.05 || v > 0.1) { input.value = pc(extras[i]); $('status-extra')?.remove(); input.closest('.number').insertAdjacentHTML('afterend', '<small id="status-extra" class="empty">Enter −5 to 10.</small>'); return; }
    extras[i] = Math.round(v * 10000) / 10000; saveExtras(); renderExpected();
  }));
  $('extras-reset')?.addEventListener('click', () => { extras = defaultExtras.slice(); saveExtras(); renderExpected(); });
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

// Workbook stress scenarios in the same asset order as DATA.assets.
const stressScenarios = [
  [
    "Dot-com bust · 2000–02",
    [
      -0.5,
      -0.55,
      -0.65,
      -0.5,
      -0.8,
      0.15,
      0.1,
      null
    ]
  ],
  [
    "Global financial crisis · 2008",
    [
      -0.6,
      -0.7,
      -0.75,
      -0.58,
      -0.35,
      0.3,
      0.08,
      null
    ]
  ],
  [
    "India stagflation · 2011–13",
    [
      -0.28,
      -0.35,
      -0.45,
      -0.27,
      0.22,
      0.3,
      0.02,
      null
    ]
  ],
  [
    "COVID crash · 2020",
    [
      -0.38,
      -0.4,
      -0.45,
      -0.35,
      -0.22,
      0.05,
      0.02,
      -0.5
    ]
  ],
  [
    "Rate shock · 2022",
    [
      -0.18,
      -0.22,
      -0.3,
      -0.18,
      -0.32,
      0.08,
      0.0,
      -0.75
    ]
  ]
];

const comparisonModels = [...planIds.map(id => model(weights[id])), nifty];
const comparisonNames = ['Plan A', 'Plan B', 'Plan C', 'Nifty 50'];
const comparisonColors = ['#3c67a9', '#8629ec', '#a35ad8', '#1b2a35'];
function renderHistory() {
  const curves=comparisonModels.map((m,i)=>series(comparisonNames[i],m.wealth,comparisonColors[i],i===3?'7 4':''));
  $('track-record').innerHTML=drawLines(curves,[[0,'Jan 2006'],[5,'2010'],[10,'2015'],[15,'2020'],[21,'Sep 2026']],'Historical growth of one lakh',{historical:true})+
    '<p class="note">Reset to the target mix each January, after fund costs. Debt earns a fixed 7%. Bitcoin is left out (its share is spread over the other assets): it had no price before 2014.</p>';
  const annual=comparisonModels.map(m=>m.annual);
  const observations=annual.flat();
  const min=Math.floor(Math.min(0,...observations)*4)/4;
  const max=Math.max(.25,Math.ceil(Math.max(...observations)*4)/4);
  const x=i=>70+33*i;
  const groups=annual.map((values,j)=>{
    const top=20+j*102, y=v=>top+(max-v)/(max-min)*64;
    let g=label(6,top+23,comparisonNames[j],'start')+line(64,y(0),765,y(0),'zero')+
      label(62,top+6,percent(max,0),'end')+label(62,top+65,percent(min,0),'end');
    values.forEach((v,i)=>{
      const height=Math.abs(y(0)-y(v));
      g+='<rect x="'+x(i)+'" y="'+Math.min(y(v),y(0))+'" height="'+Math.max(height,.6)+'" width="21" fill="'+(v<0?'#e8006f':comparisonColors[j])+'"><title>'+comparisonNames[j]+' · '+(2006+i)+' · '+percent(v)+'</title></rect>';
    });
    return g;
  });
  const ticks=Array.from({length:11},(_,i)=>label(x(i*2)+10,406,i===10?'26*':String(2006+i*2).slice(-2))).join('');
  const rows=DATA.history.map((_,i)=>[i===20?'2026 · Jan–Sep':2006+i,...annual.map(v=>percent(v[i]))]);
  $('annual-bars').innerHTML='<div class="multi-chart" tabindex="0" aria-label="Scrollable calendar returns"><svg viewBox="0 0 790 416" role="img" aria-label="Calendar returns on a common scale for each plan and Nifty">'+groups.join('')+ticks+'</svg></div>'+
    '<p class="note">Red bars show losses. *2026 covers January–September.</p><details class="chart-data"><summary>Annual return data</summary>'+table(['Year',...comparisonNames],rows,'Annual returns')+'</details>';
}
function stressEstimate(mix,shocks) {
  let available=0, impact=0;
  mix.forEach((w,i)=>{if(shocks[i]!==null){available+=w;impact+=w*shocks[i];}});
  return available?percent(impact/available):'—';
}
function recovery(m) {
  const f=m.fall;
  if(f.worst===0) return 'No recorded fall';
  return percent(f.worst)+'<small>'+monthLabel(f.from)+' to '+monthLabel(f.low)+' · '+(f.back<0?'not yet recovered':'recovered '+monthLabel(f.back))+'</small>';
}
function renderDownside() {
  const mixes=[...planIds.map(id=>weights[id]),benchmark];
  const stats=[
    ['Worst calendar year', m=>percent(m.worstYear)+'<small>'+m.worstYearDate+'</small>'],
    ['Largest fall · month-end', recovery],
    ['Weakest 5 years / year', m=>percent(m.five.worst.value)+'<small>'+m.five.label(m.five.worst)+'</small>'],
    ['Weakest 10 years / year', m=>percent(m.ten.worst.value)+'<small>'+m.ten.label(m.ten.worst)+'</small>'],
    ['10-year periods under 10% / year', m=>Math.round(100*m.ten.below(.10))+'%<small>of '+m.ten.count+'</small>'],
    ['Loss years · 2006–2025', m=>m.annual.slice(0,20).filter(v=>v<0).length+' of 20']
  ];
  const rollRows=[5,10].flatMap(y=>[
    [y+' years · weakest',m=>percent(m[y===5?'five':'ten'].worst.value)],
    [y+' years · median',m=>percent(m[y===5?'five':'ten'].median)],
    [y+' years · best',m=>percent(m[y===5?'five':'ten'].best.value)]]);
  $('downside').innerHTML=table(['Historical measure',...comparisonNames],stats.map(([name,fn])=>[name,...comparisonModels.map(fn)]),'Historical losses and recoveries')+
    '<p class="note">Falls and rolling periods use month-end values, December 2005 to September 2026. Falls within a month can be deeper.</p>'+
    '<h3>Rolling returns</h3>'+table(['Return per year',...comparisonNames],rollRows.map(([name,fn])=>[name,...comparisonModels.map(fn)]),'Rolling returns')+
    '<p class="note">Every 5- and 10-year period starting at a month-end since December 2005: 190 and 130 periods. They overlap, so they are not independent outcomes.</p><h3>Estimated peak-to-trough moves</h3>'+
    table(['Crisis',...comparisonNames],stressScenarios.map(([name,shocks])=>[name,...mixes.map(w=>stressEstimate(w,shocks))]),'Crisis stress estimates')+
    '<p class="note">Workbook asset shocks applied to the current mix. Pre-2014 scenarios exclude Bitcoin and rescale the remaining weights.</p>';
}
$('highlight').value=current;
$('highlight').addEventListener('change',()=>{current=$('highlight').value;persist();refreshSimulation();});
refreshSimulation();
renderHistory();
renderDownside();

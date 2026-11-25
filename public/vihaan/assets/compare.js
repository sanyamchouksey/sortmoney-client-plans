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
const comparisonColors = ['#296c99', '#802bd0', '#bc417f', '#b16c00'];
function renderHistory() {
  const curves=comparisonModels.map((m,i)=>series(comparisonNames[i],m.wealth,comparisonColors[i],i===3?'7 4':''));
  $('track-record').innerHTML=drawLines(curves,[[0,'Jan 2006'],[5,'2010'],[10,'2015'],[15,'2020'],[21,'Sep 2026']],'Historical growth of one lakh',{historical:true})+
    '<p class="note">Annual reset to target weights, after fund costs. Debt and Bitcoin use fixed 7% and 12% returns.</p>';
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
      g+='<rect x="'+x(i)+'" y="'+Math.min(y(v),y(0))+'" height="'+Math.max(height,.6)+'" width="21" fill="'+(v<0?'#b53b55':comparisonColors[j])+'"><title>'+comparisonNames[j]+' · '+(2006+i)+' · '+percent(v)+'</title></rect>';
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
function worstFive(m) {
  const windows=Array.from({length:16},(_,i)=>(m.wealth[i+5]/m.wealth[i])**.2-1);
  const value=Math.min(...windows), first=2006+windows.indexOf(value);
  return percent(value)+'<small>'+first+'–'+(first+4)+'</small>';
}
function recovery(m) {
  let peak=0, trough=0, reference=0, worst=0;
  m.wealth.forEach((v,i)=>{
    if(v>m.wealth[peak]) peak=i;
    const decline=v/m.wealth[peak]-1;
    if(decline<worst){worst=decline;trough=i;reference=peak;}
  });
  if(worst===0) return 'No recorded decline';
  const recovered=m.wealth.findIndex((v,i)=>i>trough && v>=m.wealth[reference]);
  return percent(worst)+'<small>'+String(2005+trough)+' low · '+(recovered<0?'unrecovered':'recovered '+(2005+recovered))+'</small>';
}
function renderDownside() {
  const mixes=[...planIds.map(id=>weights[id]),benchmark];
  const stats=[
    ['Worst calendar year', m=>percent(m.worstYear)+'<small>'+m.worstYearDate+'</small>'],
    ['Largest observed drawdown', recovery],
    ['Weakest 5-year return / year', worstFive],
    ['Weakest 10-year return / year', m=>percent(m.worst)+'<small>'+m.start+'–'+(m.start+9)+'</small>'],
    ['Loss years · 2006–2025', m=>m.annual.slice(0,20).filter(v=>v<0).length+' of 20']
  ];
  $('downside').innerHTML=table(['Historical measure',...comparisonNames],stats.map(([name,fn])=>[name,...comparisonModels.map(fn)]),'Historical losses and recoveries')+
    '<p class="note">Drawdowns use year-end observations and September 2026. Intra-year falls can be deeper.</p><h3>Estimated peak-to-trough moves</h3>'+
    table(['Crisis',...comparisonNames],stressScenarios.map(([name,shocks])=>[name,...mixes.map(w=>stressEstimate(w,shocks))]),'Crisis stress estimates')+
    '<p class="note">Workbook asset shocks applied to the current mix. Pre-2014 scenarios exclude Bitcoin and rescale the remaining weights.</p>';
}
$('highlight').value=current;
$('highlight').addEventListener('change',()=>{current=$('highlight').value;persist();refreshSimulation();});
refreshSimulation();
renderHistory();
renderDownside();

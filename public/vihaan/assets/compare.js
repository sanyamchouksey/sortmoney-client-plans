// Workbook stress scenarios in the same asset order as DATA.assets.
const stressScenarios = [
  [
    "Dot-com bust, 2000–02",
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
    "Global financial crisis, 2008",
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
    "India stagflation, 2011–13",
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
    "COVID crash, 2020",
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
    "Rate shock, 2022",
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
    '<p class="note">'+(settings.rebalance?'Reset to the target mix each January':'No rebalancing: holdings drift')+', after fund costs. Debt earns a fixed 7%. Bitcoin is left out (its share is spread over the other assets): it had no price before 2014.</p>';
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
      g+='<rect x="'+x(i)+'" y="'+Math.min(y(v),y(0))+'" height="'+Math.max(height,.6)+'" width="21" fill="'+(v<0?'#e8006f':comparisonColors[j])+'"><title>'+comparisonNames[j]+', '+(2006+i)+': '+percent(v)+'</title></rect>';
    });
    return g;
  });
  const ticks=Array.from({length:11},(_,i)=>label(x(i*2)+10,406,i===10?'26*':String(2006+i*2).slice(-2))).join('');
  const rows=DATA.history.map((_,i)=>[i===20?'2026 (Jan–Sep)':2006+i,...annual.map(v=>percent(v[i]))]);
  $('annual-bars').innerHTML='<div class="multi-chart" tabindex="0" aria-label="Scrollable calendar returns"><svg viewBox="0 0 790 416" role="img" aria-label="Calendar returns on a common scale for each plan and Nifty">'+groups.join('')+ticks+'</svg></div>'+
    '<p class="note">Red bars show losses. *2026 covers January–September.</p><details class="chart-data"><summary>Annual return data</summary>'+table(['Year',...comparisonNames],rows,'Annual returns')+'</details>';
}
function stressEstimate(mix,shocks) {
  let available=0, impact=0;
  mix.forEach((w,i)=>{if(shocks[i]!==null){available+=w;impact+=w*shocks[i];}});
  return available?impact/available:null;
}
function renderDownside() {
  const mixes=[...planIds.map(id=>weights[id]),benchmark], M=comparisonModels, each=f=>M.map(f);
  const ten=M[0].ten.count, five=M[0].five.count;
  const rows=[
    {group:'Falls'},
    {label:'Worst calendar year',values:each(m=>m.worstYear),when:each(m=>String(m.worstYearDate)),better:'high'},
    {label:'Deepest fall from a peak',values:each(m=>m.fall.worst),better:'high',key:true},
    {label:'Fell from',values:each(m=>m.fall.from),show:monthLabel,plain:true},
    {label:'Fell to',values:each(m=>m.fall.low),show:monthLabel,plain:true},
    {label:'Back at the peak by',values:each(m=>m.fall.back<0?null:m.fall.back),show:monthLabel,plain:true},
    {label:'Months below the peak',values:each(m=>m.fall.back<0?null:m.fall.back-m.fall.from),show:x=>x+' months',better:'low'},
    {label:'Years with a loss, 2006 to 2025',values:each(m=>m.annual.slice(0,20).filter(v=>v<0).length),show:x=>x+' of 20',better:'low'},
    {group:'Weakest stretches, return a year'},
    {label:'Weakest 5 years',values:each(m=>m.five.worst.value),when:each(m=>m.five.label(m.five.worst)),better:'high'},
    {label:'Weakest 10 years',values:each(m=>m.ten.worst.value),when:each(m=>m.ten.label(m.ten.worst)),better:'high'},
    {label:'10-year periods below 10% a year',values:each(m=>m.ten.below(.10)),show:x=>Math.round(100*x)+'% ('+Math.round(x*ten)+' of '+ten+')',better:'low'}
  ];
  const roll=[[5,'five',five],[10,'ten',ten]].flatMap(([y,k,n])=>[
    {group:y+'-year periods ('+n+')'},
    {label:'Weakest',values:each(m=>m[k].worst.value),better:'high'},
    {label:'Median',values:each(m=>m[k].median),better:'high',key:true},
    {label:'Best',values:each(m=>m[k].best.value),better:'high'}]);
  const stress=[{group:'Estimated fall in each crisis'},...stressScenarios.map(([name,shocks])=>({label:name,values:mixes.map(w=>stressEstimate(w,shocks)),better:'high'}))];
  $('downside').innerHTML=compareTable(comparisonNames,comparisonColors,rows,'Historical losses and recoveries')+
    '<ul class="notes"><li><b>Green</b> is the best figure in each row; <b class="loss">pink</b> is a loss.</li><li>Falls and rolling periods use month-end values, December 2005 to September 2026; a fall within a month can be deeper. A date next to a measure applies to every column.</li></ul>'+
    '<h3>Rolling returns, a year</h3>'+compareTable(comparisonNames,comparisonColors,roll,'Rolling returns')+
    '<p class="note">Every 5- and 10-year period starting at a month-end since December 2005, as a '+basisWord()+'. They overlap, so they are not independent outcomes.</p>'+
    '<h3>Crisis stress test</h3>'+compareTable(comparisonNames,comparisonColors,stress,'Crisis stress estimates')+
    '<p class="note">Workbook asset shocks applied to the current mix. Crises before 2014 leave Bitcoin out and rescale the other weights.</p>';
}
$('highlight').value=current;
$('highlight').addEventListener('change',()=>{current=$('highlight').value;persist();refreshSimulation();});
refreshSimulation();
renderHistory();
renderDownside();

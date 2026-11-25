// Deferred before navigation.js. The page calls this only after its allocation state is ready.
let pendingSimulation=null,simulationTimer,simulationVersion=0,simulationData=null;
const scenarioStyles={A:'#3c67a9',B:'#8629ec',C:'#a35ad8',Nifty:'#1b2a35'};
const simulationTarget=()=>document.getElementById(document.body.dataset.view==='choose'?'forecast':'growth');
function cancelSimulation(){
  simulationVersion++;clearTimeout(simulationTimer);pendingSimulation?.abort();simulationData=null;
}
function refreshSimulation(){
  cancelSimulation();
  if(page==='customize' && draft.length && !valid(draft)){
    simulationTarget().textContent='Complete the 100% allocation to see results.';return;
  }
  const target=simulationTarget(), version=simulationVersion;
  target.textContent='Simulating shared market paths…';
  const ids=page==='choose'?planIds:[current];
  const transfers=Array.from({length:20},(_,i)=>i===19?.10:i>=16?.15:0);
  // Planning rates go with each portfolio: the plans use the edited expected returns (no cost on active classes,
  // whose extra is already after costs); Nifty uses the Nifty 50 base and its index-fund cost.
  const portfolios=ids.map(id=>({id,weights:weights[id].map(w=>w/100),annualFee:dot(weights[id].map(w=>w/100),costs()),rates:currentRates(),rebalance:settings.rebalance,reserveTransfers:transfers}));
  portfolios.push({id:'Nifty',weights:benchmark.map(w=>w/100),annualFee:DATA.benchmark.fee,rates:benchmarkRates(),reserveTransfers:$('sim-match').checked?transfers:new Array(20).fill(0)});
  const basis=$('sim-basis').value;
  simulationTimer=setTimeout(async ()=>{
    const controller=new AbortController();pendingSimulation=controller;
    const timeout=setTimeout(()=>controller.abort(),20000);
    try{
      const url=(onDisk?'https://sortmoney.co':'')+'/vihaan/api/v1/simulations';
      const response=await fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},signal:controller.signal,
        body:JSON.stringify({years:20,paths:1024,annual:1,seed:20261125,blockYears:2,basis,portfolios})});
      if(!response.ok)throw Error('Simulation unavailable');
      const result=await response.json();
      if(version!==simulationVersion)return;
      simulationData=result;drawSimulation();
    }catch{
      if(version!==simulationVersion)return;
      target.innerHTML='<p>Simulation unavailable. <button type="button" class="quiet">Retry</button></p>';
      target.querySelector('button').addEventListener('click',refreshSimulation);
    }finally{clearTimeout(timeout);}
  },150);
}
const pathNames=['Weak markets','Typical markets','Strong markets'];
function returnBars(selected,reference,path){
  const a=selected.sampleReturns[path], b=reference.sampleReturns[path];
  const max=Math.ceil(Math.max(.05,...a,...b)*10)/10;
  const min=Math.floor(Math.min(0,...a,...b)*10)/10;
  const y=v=>14+(max-v)/(max-min)*104;
  const x=i=>46+i*31;
  let body=line(44,y(0),665,y(0),'zero');
  for(const tick of new Set([min,0,max])) body+=label(41,y(tick)+4,percent(tick,0),'end');
  [a,b].forEach((returns,j)=>returns.forEach((v,i)=>{
    const name=j?'Nifty 50':'Plan '+selected.id;
    body+='<rect x="'+(x(i)+j*10)+'" y="'+Math.min(y(0),y(v))+'" width="9" height="'+Math.max(.5,Math.abs(y(v)-y(0)))+'" fill="'+scenarioStyles[j?'Nifty':selected.id]+'"><title>'+name+', year '+(i+1)+': '+percent(v)+'</title></rect>';
  }));
  for(const i of [0,4,9,14,19])body+=label(x(i)+8,139,'Year '+(i+1));
  return '<h3>Year-by-year returns in '+pathNames[path].toLowerCase()+'</h3><div class="multi-chart" tabindex="0" aria-label="Scrollable annual returns"><svg role="img" aria-label="Paired annual investment returns before contributions" viewBox="0 0 680 148">'+body+'</svg></div>'+
    legend(['Plan '+selected.id,'Nifty 50'],[scenarioStyles[selected.id],scenarioStyles.Nifty]);
}
function drawSimulation(){
  if(!simulationData)return;
  const {results,paths,basis}=simulationData,which=$('sim-path').value;
  const display=id=>id==='Nifty'?'Nifty 50':'Plan '+id;
  const curves=results.map(r=>series(display(r.id),which==='median'?r.p50:r.samples[Number(which)],scenarioStyles[r.id],r.id==='Nifty'?'7 4':''));
  const idx=results.findIndex(r=>r.id===current);
  const focus=curves[idx],selected=results[idx];
  const fixed=projection(benchmark,.07,false).values;
  if(page==='choose')curves.push(series('Fixed 7%',fixed,'#b86800','6 4'));
  curves.push(series('Contributed',Array.from({length:21},(_,i)=>Math.min(i+1,20)),'#6a6477','2 4'));
  const fields=[
    {group:'Balance at age 21'},
    {label:'Weak (25th percentile)',values:results.map(r=>r.p25.at(-1)),show:money,better:'high'},
    {label:'Median',values:results.map(r=>r.p50.at(-1)),show:money,better:'high',key:true},
    {label:'Strong (75th percentile)',values:results.map(r=>r.p75.at(-1)),show:money,better:'high'},
    {group:'Return and risk'},
    {label:'Median return a year',values:results.map(r=>r.medianCagr),better:'high'},
    {label:'Volatility a year',values:results.map(r=>r.volatility),better:'low'},
    {label:'Sharpe ratio',values:results.map(r=>r.sharpe),show:x=>x.toFixed(2),better:'high'},
    {label:'Median deepest fall',values:results.map(r=>r.medianDrawdown),better:'high'},
    {label:'Trials ending ahead of Nifty',values:results.map(r=>r.id==='Nifty'?null:r.beatReference),show:x=>percent(x,0),better:'high',plain:true}
  ];
  const ticks=[0,4,8,12,16,20].map(i=>[i,String(2026+i),'Age '+(i+1)]);
  simulationTarget().innerHTML=drawLines(curves,ticks,'Simulated wealth across shared market paths',{band:[selected.p10,selected.p90],focus})+
    '<p class="note">Shading: middle 80% of '+display(current)+' balances at each age. '+(which==='median'?'Lines show the median balance at each age.':pathNames[which]+': every line follows the same 20 market years, the trial at the '+['25th','50th','75th'][which]+' percentile when trials are ranked by how all the plans ended.')+'</p>'+
    (which==='median'?'':returnBars(selected,results.at(-1),Number(which)))+
    compareTable(results.map(r=>display(r.id)),results.map(r=>scenarioStyles[r.id]),fields,'Simulated outcomes and risk')+'<p class="note">Across '+paths.toLocaleString('en-IN')+' trials. Green is the best figure in each row.</p>'+
    '<p class="note">'+(basis==='history'?'Equity and gold replay 2006–2025 returns, a strong period for US shares and gold, so this is not a forecast.':'Each asset grows at its expected return, with the ups and downs of 2006–2025. '+(settings.rebalance?'The mix is reset to its weights every year.':'No rebalancing: each holding drifts and new money goes in at the target mix, so over 20 years the fastest growers (mostly the Nasdaq-100) take a larger share; simulated growth can run above the expected return, with more concentration.')+'')+' Bitcoin shocks use a 12% growth and 65% volatility assumption. Debt earns 7%. Annual paths omit intra-year swings.</p>';
}
document.addEventListener('change',event=>{
  if(['sim-basis','sim-match'].includes(event.target.id))refreshSimulation();
  if(event.target.id==='sim-path')drawSimulation();
});

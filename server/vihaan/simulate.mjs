// All returns and fees are fractions. Cash amounts keep the caller's unit.
import market from './market.mjs';

export const modelVersion = 'paired-blocks-v1';
export const assetIds = market.assets;
const mean = x => x.reduce((a,b) => a+b,0)/x.length;
const last = x => x[x.length-1];

function rng(seed) {
  let state = seed;
  return () => {
    state = (state + 0x6D2B79F5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Preserve the shape and timing of the observed BTC shocks, while imposing the
// workbook's geometric return and simple-return volatility on the empirical marginal.
function bitcoinFactors() {
  const logs = market.history.filter(row => last(row) !== null).map(row => Math.log1p(last(row)));
  const center = mean(logs);
  const factors = scale => logs.map(x => 1.12*Math.exp((x-center)*scale));
  let lo=0, hi=1;
  for(let i=0;i<50;i++){
    const mid=(lo+hi)/2;
    const sample=factors(mid), average=mean(sample);
    const sd=Math.sqrt(mean(sample.map(x=>(x-average)**2)));
    if(sd<.65) lo=mid; else hi=mid;
  }
  return factors((lo+hi)/2);
}
const btc=bitcoinFactors();
const firstBtc=market.history.findIndex(row=>last(row)!==null);
const histLogMeans=assetIds.slice(0,6).map((_,i)=>mean(market.history.map(row=>Math.log1p(row[i]))));

export function validate(input) {
  function require(ok,msg){if(!ok) throw new RangeError(msg);}
  const range=(n,min,max)=>Number.isFinite(n)&&n>=min&&n<=max;
  require(input && typeof input==='object' && !Array.isArray(input),'Expected a JSON object.');
  const {years=20,paths=1024,seed=20261125,blockYears=2,basis='history',initial=0,annual=100000,portfolios}=input;
  require(Number.isInteger(years)&&range(years,1,40),'years must be 1–40.');
  require(Number.isInteger(paths)&&range(paths,64,1024),'paths must be 64–1024.');
  require(Number.isInteger(seed)&&range(seed,0,4294967295),'seed must be an unsigned 32-bit integer.');
  require(Number.isInteger(blockYears)&&range(blockYears,1,5),'blockYears must be 1–5.');
  require(['history','planning'].includes(basis),'basis must be history or planning.');
  require(range(initial,0,1e12)&&range(annual,0,1e12)&&initial+annual>0,'Provide a positive initial or annual contribution (up to 1e12 each).');
  require(Array.isArray(portfolios)&&portfolios.length>=1&&portfolios.length<=4,'Supply 1–4 portfolios.');
  const ids=new Set();
  for(const p of portfolios){
    require(p && typeof p.id==='string' && /^[A-Za-z][A-Za-z0-9_-]{0,39}$/.test(p.id)&&!ids.has(p.id),'Portfolio IDs must be distinct, short alphanumeric labels.');
    ids.add(p.id);
    require(Array.isArray(p.weights)&&p.weights.length===8&&p.weights.every(x=>range(x,0,1))&&Math.abs(p.weights.reduce((s,x)=>s+x,0)-1)<1e-8,'Eight nonnegative fractional weights must sum to 1.');
    require(range(p.annualFee??0,0,.1),'annualFee must be 0–0.10.');
    require(p.rebalance===undefined||typeof p.rebalance==='boolean','rebalance must be true or false.');
    require(p.rates===undefined||(Array.isArray(p.rates)&&p.rates.length===8&&p.rates.every(v=>range(v,-.2,.5))),'rates must be eight yearly growth rates from -0.20 to 0.50.');
    require(p.reserveTransfers===undefined||(Array.isArray(p.reserveTransfers)&&p.reserveTransfers.length===years&&p.reserveTransfers.every(v=>range(v,0,1))),'reserveTransfers must have one fraction per year.');
  }
  return {years,paths,seed,blockYears,basis,initial,annual,portfolios};
}

function quantile(sorted,q) {
  const index=(sorted.length-1)*q, lo=Math.floor(index);
  return sorted[lo]+(sorted[Math.ceil(index)]-sorted[lo])*(index-lo);
}

export function simulate(input) {
  const {years,paths,seed,blockYears,basis,initial,annual,portfolios}=validate(input);
  const random=rng(seed);
  const marketYears=market.history.length;
  const sequences=new Uint16Array(years*paths);
  for(let path=0;path<paths;path++){
    let year=0;
    for(let t=0;t<years;t++){
      year=t%blockYears===0 ? Math.floor(random()*marketYears) : (year+1)%marketYears;
      const cryptoIndex=year<firstBtc?Math.floor(random()*btc.length):year-firstBtc;
      sequences[path*years+t]=year*btc.length+cryptoIndex;
    }
  }
  const terminal=[];
  const results=portfolios.map(p=>{
    const fee=p.annualFee??0;
    const reserve=p.reserveTransfers??new Array(years).fill(0);
    // Precompute every joint annual shock, shared across every subsequent trajectory: one growth factor per asset.
    // Planning: each asset's yearly returns are shifted to grow at its rate (the portfolio's own rates if given).
    const rates=basis==='planning'?(p.rates??market.rates):null;
    const btcScale=rates?(1+rates[7])/1.12:1;
    const assetFactors=market.history.flatMap(row=>btc.map(factor=>{
      const f=new Float64Array(8);
      for(let j=0;j<6;j++) f[j]=(1+row[j])*Math.exp(rates?Math.log1p(rates[j])-histLogMeans[j]:0);
      f[6]=rates?1+rates[6]:1.07; f[7]=factor*btcScale;
      return f;
    }));
    // Rebalanced (the default): the mix is back at its weights every year, so one factor per year covers it.
    const factors=assetFactors.map(f=>p.weights.reduce((s,w,j)=>s+w*f[j],0)-fee);
    const rebalance=p.rebalance??true;
    const balances=Array.from({length:years+1},()=>new Float64Array(paths));
    const returns=new Float64Array(years*paths),cagrs=new Float64Array(paths),drawdowns=new Float64Array(paths);
    let annualSum=0,annualSq=0;
    for(let path=0;path<paths;path++){
      let core=initial+annual,cash=0,unit=1,peak=1,worst=0;
      // Without rebalancing, each asset is held on its own: new money goes in at the target weights, then drifts.
      const hold=rebalance?null:p.weights.map(w=>w*core);
      balances[0][path]=core;
      for(let t=0;t<years;t++){
        const before=core+cash, seq=sequences[path*years+t];
        if(rebalance) core*=factors[seq];
        else { const f=assetFactors[seq]; let total=0; for(let j=0;j<8;j++){hold[j]*=f[j]-fee; total+=hold[j];} core=total; }
        cash*=1.07;
        const factor=(core+cash)/before;
        const ret=factor-1;
        returns[path*years+t]=ret;
        annualSum+=ret; annualSq+=ret*ret;
        unit*=factor;peak=Math.max(peak,unit);worst=Math.min(worst,unit/peak-1);
        if(t+1<years){ core+=annual; if(hold) for(let j=0;j<8;j++) hold[j]+=annual*p.weights[j]; }
        const transfer=core*reserve[t];core-=transfer;cash+=transfer;
        if(hold&&transfer) for(let j=0;j<8;j++) hold[j]*=1-reserve[t];
        balances[t+1][path]=core+cash;
      }
      cagrs[path]=unit**(1/years)-1;drawdowns[path]=worst;
    }
    terminal.push(balances[years].slice());
    const kept=balances.map(row=>row.slice());   // unsorted, for the named market paths below
    const p10=[],p25=[],p50=[],p75=[],p90=[];
    for(const row of balances){row.sort();p10.push(quantile(row,.1));p25.push(quantile(row,.25));p50.push(quantile(row,.5));p75.push(quantile(row,.75));p90.push(quantile(row,.9));}
    const average=annualSum/(years*paths);
    const volatility=Math.sqrt(Math.max(0,annualSq/(years*paths)-average**2));
    return {id:p.id,p10,p25,p50,p75,p90,kept,returns,medianCagr:quantile(cagrs.sort(),.5),volatility,
      sharpe:volatility>1e-7?(average-.07)/volatility:null,medianDrawdown:quantile(drawdowns.sort(),.5)};
  });
  // Last portfolio is the reference. Compare ending balances within each trial.
  for(let j=0;j<results.length;j++){
    let wins=0,ties=0;
    for(let i=0;i<paths;i++){
      const ref=last(terminal)[i],delta=terminal[j][i]-ref;
      if(Math.abs(delta)<=1e-10*Math.max(1,ref)) ties++; else if(delta>0) wins++;
    }
    results[j].beatReference=wins/paths;results[j].tieReference=ties/paths;
  }
  // Three named market paths, shared by every portfolio: each trial is scored by how all the portfolios ended
  // (mean log ending balance), and the trials at the 25th, 50th and 75th percentile of that score are shown.
  const score=Array.from({length:paths},(_,i)=>terminal.reduce((s,t)=>s+Math.log(t[i]),0)/terminal.length);
  const order=Array.from({length:paths},(_,i)=>i).sort((a,b)=>score[a]-score[b]);
  const marketPaths=[['weak',.25],['typical',.5],['strong',.75]].map(([name,q])=>({name,percentile:q,trial:order[Math.round((paths-1)*q)]}));
  for(const r of results){
    r.samples=marketPaths.map(m=>r.kept.map(row=>row[m.trial]));
    r.sampleReturns=marketPaths.map(m=>Array.from(r.returns.subarray(m.trial*years,(m.trial+1)*years)));
    delete r.kept;delete r.returns;
  }
  return {version:modelVersion,dataset:market.id,years,paths,seed,blockYears,basis,reference:last(portfolios).id,marketPaths,results};
}
